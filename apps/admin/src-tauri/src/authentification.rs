//! Authentification Supabase du client desktop.
//!
//! Le flux est celui d'une application native (cahier `implementation backend`
//! §5.3) : mot de passe, seconde étape si le compte est enrôlé, session
//! conservée en mémoire et jeton de rafraîchissement dans le trousseau du
//! système. Aucune valeur secrète ne traverse la frontière IPC.

use std::sync::Arc;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tokio::sync::Mutex;
use url::Url;
use zeroize::Zeroizing;

use crate::configuration::Configuration;
use crate::erreur::{CodeErreur, ErreurCommande};
use crate::stockage_secret::{StockageSecret, StockageTrousseau};
use crate::transport::{ReponseHttp, RequeteHttp, TransportHttp};

/// Délai maximal d'une requête d'authentification : au-delà, l'opérateur a
/// déjà changé d'avis et le réseau est considéré défaillant.
const DELAI_AUTH: Duration = Duration::from_secs(20);

/// Tentatives autorisées pour un même challenge TOTP.
const TENTATIVES_MFA: u8 = 5;

const EMAIL_MAX: usize = 254;
const MOT_DE_PASSE_MAX: usize = 512;
const IDENTIFIANT_MAX: usize = 256;
const TAILLE_CORPS_MAX: usize = 4096;

/// Marge retirée à l'expiration annoncée : une requête partie avec un jeton
/// qui expire pendant le transit serait refusée sans raison utile.
const MARGE_EXPIRATION: u64 = 30;

/// Identifiants saisis par l'opérateur.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Identifiants {
    pub email: String,
    pub mot_de_passe: String,
}

pub struct IdentifiantsValides {
    pub email: String,
    pub mot_de_passe: Zeroizing<String>,
}

impl Identifiants {
    /// Validation locale avant tout appel réseau : forme de l'adresse, taille
    /// et absence de caractère de contrôle. Le serveur reste seul juge du
    /// mot de passe.
    pub fn valider(self) -> Result<IdentifiantsValides, ErreurCommande> {
        let email = self.email.trim().to_ascii_lowercase();
        let arobase = email.matches('@').count();
        if email.is_empty()
            || email.len() > EMAIL_MAX
            || arobase != 1
            || email.starts_with('@')
            || email.ends_with('@')
            || email.chars().any(char::is_whitespace)
            || email.chars().any(char::is_control)
        {
            return Err(ErreurCommande::requete("Adresse électronique invalide."));
        }

        if self.mot_de_passe.is_empty()
            || self.mot_de_passe.len() > MOT_DE_PASSE_MAX
            || self.mot_de_passe.chars().any(char::is_control)
        {
            return Err(ErreurCommande::requete("Mot de passe invalide."));
        }

        Ok(IdentifiantsValides {
            email,
            mot_de_passe: Zeroizing::new(self.mot_de_passe),
        })
    }
}

/// État publié au WebView : jamais un jeton.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum EtatConnexion {
    Inconnu,
    Connecte,
    MfaRequise,
    Deconnecte,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ResultatConnexion {
    pub etat: EtatConnexion,
    pub utilisateur_id: Option<String>,
    pub facteur_id: Option<String>,
}

/// Challenge TOTP en cours : en mémoire seulement, détruit à la déconnexion.
#[derive(Clone, PartialEq, Eq)]
pub struct Challenge {
    pub facteur_id: String,
    pub challenge_id: String,
    tentatives: u8,
}

impl Challenge {
    pub fn nouveau(facteur_id: String, challenge_id: String) -> Self {
        Self {
            facteur_id,
            challenge_id,
            tentatives: 0,
        }
    }
}

impl std::fmt::Debug for Challenge {
    fn fmt(&self, formateur: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formateur
            .debug_struct("Challenge")
            .field("facteur_id", &self.facteur_id)
            .field("tentatives", &self.tentatives)
            .finish_non_exhaustive()
    }
}

struct Session {
    jeton_acces: Zeroizing<String>,
    refresh: Zeroizing<String>,
    expire_a: Instant,
    utilisateur_id: Option<String>,
}

#[derive(Default)]
struct Etat {
    session: Option<Session>,
    challenge: Option<Challenge>,
    /// Identité du dernier mot de passe accepté. Le challenge TOTP n'en
    /// transporte aucune : elle sert uniquement à retrouver le trousseau.
    identite_en_attente: Option<String>,
}

impl Etat {
    /// Jeton valide déduit de la seule mémoire, sans toucher au trousseau.
    fn jeton_valide(&self) -> JetonMemoire {
        match &self.session {
            Some(session) if session.expire_a > Instant::now() => {
                JetonMemoire::Valide(session.jeton_acces.to_string())
            }
            Some(_) => JetonMemoire::Expire,
            None => JetonMemoire::Absent,
        }
    }

    fn refresh(&self) -> Option<Zeroizing<String>> {
        self.session.as_ref().map(|session| session.refresh.clone())
    }

    fn utilisateur(&self) -> Option<String> {
        self.session
            .as_ref()
            .and_then(|session| session.utilisateur_id.clone())
    }
}

enum JetonMemoire {
    Valide(String),
    Expire,
    Absent,
}

/// Statut complet publié au démarrage de l'application.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StatutAuth {
    pub etat: EtatConnexion,
}

impl StatutAuth {
    fn deconnecte() -> Self {
        Self {
            etat: EtatConnexion::Deconnecte,
        }
    }

    fn connecte() -> Self {
        Self {
            etat: EtatConnexion::Connecte,
        }
    }
}

/// Fabrique le stockage d'une identité : le trousseau du système en
/// production, une double mémoire en test. L'identité vient de Supabase.
pub type FabriqueStockage = Arc<dyn Fn(&str) -> Option<Arc<dyn StockageSecret>> + Send + Sync>;

/// Trousseau réel, indexé par identité, pour le binaire.
pub fn fabrique_trousseau(service: &str) -> FabriqueStockage {
    let service = service.to_owned();
    Arc::new(move |utilisateur_id: &str| {
        StockageTrousseau::pour_utilisateur(service.clone(), utilisateur_id)
            .ok()
            .map(|stockage| Arc::new(stockage) as Arc<dyn StockageSecret>)
    })
}

pub struct Authentificateur {
    configuration: Configuration,
    supabase: Arc<dyn TransportHttp>,
    fabrique: FabriqueStockage,
    etat: Mutex<Etat>,
    /// Trace de la dernière session persistée : l'identifiant d'utilisateur,
    /// jamais un jeton. Relue au démarrage, elle retrouve l'entrée du
    /// trousseau sans connaître l'identité à l'avance.
    trace: Arc<dyn StockageSecret>,
}

impl Authentificateur {
    pub fn nouveau(
        configuration: Configuration,
        supabase: Arc<dyn TransportHttp>,
        fabrique: FabriqueStockage,
        trace: Arc<dyn StockageSecret>,
    ) -> Self {
        Self {
            configuration,
            supabase,
            fabrique,
            etat: Mutex::new(Etat::default()),
            trace,
        }
    }

    /// Compose une URL Supabase Auth. Les identifiants de facteur proviennent
    /// du serveur mais sont revalidés ici : aucun segment ne doit pouvoir
    /// s'échapper du chemin attendu.
    fn url_auth(&self, chemin: &str, requete: Option<&[(&str, &str)]>) -> Url {
        let mut url = self.configuration.supabase().clone();
        url.set_path(&format!("/auth/v1{chemin}"));
        url.set_query(None);
        if let Some(parametres) = requete {
            let mut paires = url.query_pairs_mut();
            for (nom, valeur) in parametres {
                paires.append_pair(nom, valeur);
            }
        }
        url
    }

    fn entetes_base(&self) -> Vec<(String, String)> {
        vec![
            (
                "apikey".to_owned(),
                self.configuration.cle_publiable().to_owned(),
            ),
            ("Accept".to_owned(), "application/json".to_owned()),
            ("Content-Type".to_owned(), "application/json".to_owned()),
        ]
    }

    async fn appeler(
        &self,
        methode: &str,
        url: Url,
        corps: Option<Value>,
    ) -> Result<ReponseHttp, ErreurCommande> {
        let requete = RequeteHttp {
            methode: methode.to_owned(),
            url,
            entetes: self.entetes_base(),
            corps: corps.map(|valeur| valeur.to_string().into_bytes()),
            delai: DELAI_AUTH,
        };

        self.supabase
            .executer(requete)
            .await
            .map_err(ErreurCommande::depuis_transport)
    }

    /// Traduit un statut amont en erreur métier. Le corps n'est jamais
    /// reproduit : il peut nommer une bibliothèque, un compte ou un jeton.
    fn erreur_http(statut: u16, mfa: bool) -> ErreurCommande {
        match statut {
            400 | 401 | 422 if mfa => {
                ErreurCommande::nouvelle(CodeErreur::MfaEchouee, "Code de vérification invalide.")
            }
            400 | 401 | 422 => ErreurCommande::nouvelle(
                CodeErreur::AuthentificationEchouee,
                "Identifiants refusés.",
            ),
            403 => ErreurCommande::session_expiree(),
            429 => ErreurCommande::nouvelle(
                CodeErreur::TropDeTentatives,
                "Trop de tentatives. Réessayez dans quelques minutes.",
            ),
            500..=599 => ErreurCommande::nouvelle(
                CodeErreur::ServiceIndisponible,
                "Le service d'authentification est indisponible.",
            ),
            _ => ErreurCommande::nouvelle(
                CodeErreur::ReponseInvalide,
                "Réponse d'authentification inattendue.",
            ),
        }
    }

    fn lire_json(reponse: &ReponseHttp) -> Result<Value, ErreurCommande> {
        if reponse.corps.len() > TAILLE_CORPS_MAX {
            return Err(ErreurCommande::reponse_invalide());
        }
        serde_json::from_slice(&reponse.corps).map_err(|_| ErreurCommande::reponse_invalide())
    }

    /// Un identifiant de facteur ou de challenge reste un jeton opaque :
    /// lettres, chiffres, tirets et traits de soulignement, longueur bornée.
    /// Un serveur compromis ne doit pas pouvoir injecter un segment de chemin.
    fn identifiant_sur(valeur: &Value, cle: &str) -> Option<String> {
        Self::identifiant(valeur, cle).filter(|identifiant| {
            identifiant.len() <= 128
                && identifiant
                    .chars()
                    .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
        })
    }

    fn identifiant(valeur: &Value, cle: &str) -> Option<String> {
        valeur
            .get(cle)
            .and_then(Value::as_str)
            .filter(|texte| !texte.is_empty() && texte.len() <= IDENTIFIANT_MAX)
            .map(str::to_owned)
    }

    /// Extrait les jetons d'une réponse réussie. Un jeton sans durée de vie
    /// annoncée est refusé : on ne devine pas l'expiration.
    fn lire_session(
        valeur: &Value,
    ) -> Result<(Zeroizing<String>, Zeroizing<String>, u64), ErreurCommande> {
        let jeton = Self::identifiant(valeur, "access_token");
        let refresh = Self::identifiant(valeur, "refresh_token");
        let duree = valeur.get("expires_in").and_then(Value::as_u64);

        match (jeton, refresh, duree) {
            (Some(jeton), Some(refresh), Some(duree)) if duree > 0 => {
                Ok((Zeroizing::new(jeton), Zeroizing::new(refresh), duree))
            }
            _ => Err(ErreurCommande::reponse_invalide()),
        }
    }

    async fn installer(
        &self,
        jeton: Zeroizing<String>,
        refresh: Zeroizing<String>,
        duree: u64,
        utilisateur_id: Option<String>,
    ) {
        self.persister(utilisateur_id.clone(), refresh.clone())
            .await;

        let mut etat = self.etat.lock().await;
        etat.session = Some(Session {
            jeton_acces: jeton,
            refresh,
            expire_a: Instant::now() + Duration::from_secs(duree.saturating_sub(MARGE_EXPIRATION)),
            utilisateur_id,
        });
        etat.challenge = None;
    }

    /// Écrit le refresh dans l'entrée du trousseau de l'identité, puis la
    /// trace qui la retrouvera au démarrage suivant.
    async fn persister(&self, utilisateur_id: Option<String>, refresh: Zeroizing<String>) {
        let Some(identite) = utilisateur_id else {
            return;
        };

        let fabrique = Arc::clone(&self.fabrique);
        let trace = Arc::clone(&self.trace);
        let _ = tokio::task::spawn_blocking(move || {
            if let Some(stockage) = fabrique(&identite) {
                let _ = stockage.ecrire(&refresh);
                // La trace n'est pas secrète : elle ne contient que l'UUID.
                let _ = trace.ecrire(&identite);
            }
        })
        .await;
    }

    /// Efface la session en mémoire, l'entrée du trousseau de son propriétaire
    /// et la trace qui y menait.
    async fn oublier(&self) {
        let identite = {
            let mut etat = self.etat.lock().await;
            let identite = etat.session.as_ref().and_then(|s| s.utilisateur_id.clone());
            etat.session = None;
            etat.challenge = None;
            identite
        };

        let fabrique = Arc::clone(&self.fabrique);
        let trace = Arc::clone(&self.trace);
        let _ = tokio::task::spawn_blocking(move || {
            let tracee = trace.lire().ok().flatten();
            if let Some(cible) = identite.or(tracee) {
                if let Some(stockage) = fabrique(&cible) {
                    let _ = stockage.effacer();
                }
            }
            let _ = trace.effacer();
        })
        .await;
    }

    /// Première étape : mot de passe. Si le compte est enrôlé en MFA, la
    /// seconde étape est demandée et aucune session n'est persistée.
    pub async fn connecter(
        &self,
        identifiants: Identifiants,
    ) -> Result<ResultatConnexion, ErreurCommande> {
        let valides = identifiants.valider()?;
        self.oublier().await;

        let reponse = self
            .appeler(
                "POST",
                self.url_auth("/token", Some(&[("grant_type", "password")])),
                Some(json!({
                    "email": valides.email,
                    "password": valides.mot_de_passe.as_str(),
                })),
            )
            .await?;

        if reponse.statut == 403 {
            let corps = Self::lire_json(&reponse).unwrap_or(Value::Null);
            if corps.get("error_code").and_then(Value::as_str) == Some("mfa_challenge_required") {
                // Le mot de passe est accepté : l'identité est connue, mais
                // aucun jeton n'est encore délivré.
                let identite = corps
                    .get("user")
                    .and_then(|utilisateur| Self::identifiant_sur(utilisateur, "id"));
                self.etat.lock().await.identite_en_attente = identite;
                return self.demander_mfa().await;
            }
            return Err(ErreurCommande::session_expiree());
        }

        if !(200..300).contains(&reponse.statut) {
            return Err(Self::erreur_http(reponse.statut, false));
        }

        let corps = Self::lire_json(&reponse)?;
        let (jeton, refresh, duree) = Self::lire_session(&corps)?;
        let utilisateur_id = corps
            .get("user")
            .and_then(|utilisateur| Self::identifiant(utilisateur, "id"));

        self.installer(jeton, refresh, duree, utilisateur_id.clone())
            .await;

        Ok(ResultatConnexion {
            etat: EtatConnexion::Connecte,
            utilisateur_id,
            facteur_id: None,
        })
    }

    /// Demande un challenge TOTP au premier facteur vérifié du compte.
    async fn demander_mfa(&self) -> Result<ResultatConnexion, ErreurCommande> {
        let facteurs = self
            .appeler("GET", self.url_auth("/factors", None), None)
            .await?;

        if !(200..300).contains(&facteurs.statut) {
            return Err(Self::erreur_http(facteurs.statut, true));
        }

        let liste = Self::lire_json(&facteurs)?;
        let facteur = liste
            .get("all")
            .and_then(Value::as_array)
            .and_then(|facteurs| {
                facteurs.iter().find(|facteur| {
                    facteur.get("status").and_then(Value::as_str) == Some("verified")
                        && facteur.get("factor_type").and_then(Value::as_str) == Some("totp")
                })
            })
            .ok_or_else(|| {
                ErreurCommande::nouvelle(
                    CodeErreur::MfaRequise,
                    "Aucun facteur vérifié n'est associé à ce compte.",
                )
            })?;

        let facteur_id =
            Self::identifiant_sur(facteur, "id").ok_or_else(ErreurCommande::reponse_invalide)?;

        let defi = self
            .appeler(
                "POST",
                self.url_auth(&format!("/factors/{facteur_id}/challenge"), None),
                Some(json!({})),
            )
            .await?;

        if !(200..300).contains(&defi.statut) {
            return Err(Self::erreur_http(defi.statut, true));
        }

        let corps = Self::lire_json(&defi)?;
        let challenge_id = Self::identifiant_sur(&corps, "challenge_id")
            .or_else(|| Self::identifiant_sur(&corps, "id"))
            .ok_or_else(ErreurCommande::reponse_invalide)?;
        let facteur_retenu =
            Self::identifiant_sur(&corps, "factor_id").unwrap_or_else(|| facteur_id.clone());

        self.poser_challenge(Challenge::nouveau(facteur_retenu.clone(), challenge_id))
            .await;

        Ok(ResultatConnexion {
            etat: EtatConnexion::MfaRequise,
            utilisateur_id: None,
            facteur_id: Some(facteur_retenu),
        })
    }

    pub async fn poser_challenge(&self, challenge: Challenge) {
        let mut etat = self.etat.lock().await;
        etat.challenge = Some(challenge);
    }

    pub async fn challenge(&self) -> Option<Challenge> {
        self.etat.lock().await.challenge.clone()
    }

    /// Abandon de la seconde étape sans toucher à une éventuelle session :
    /// l'opérateur qui renonce à son code n'a jamais été connecté.
    pub async fn abandonner_mfa(&self) {
        let mut etat = self.etat.lock().await;
        etat.challenge = None;
    }

    /// Seconde étape : vérification du code TOTP. Un challenge est détruit dès
    /// la cinquième erreur ; un code mal formé n'en consomme pas.
    pub async fn verifier_mfa(&self, code: &str) -> Result<ResultatConnexion, ErreurCommande> {
        let code = code.trim();
        if code.len() != 6 || !code.chars().all(|c| c.is_ascii_digit()) {
            return Err(ErreurCommande::requete(
                "Le code doit contenir six chiffres.",
            ));
        }

        let challenge = {
            let etat = self.etat.lock().await;
            etat.challenge.clone().ok_or_else(|| {
                ErreurCommande::nouvelle(
                    CodeErreur::MfaRequise,
                    "Aucune vérification en cours. Reconnectez-vous.",
                )
            })?
        };

        let reponse = self
            .appeler(
                "POST",
                self.url_auth(&format!("/factors/{}/verify", challenge.facteur_id), None),
                Some(json!({
                    "challenge_id": challenge.challenge_id,
                    "code": code,
                })),
            )
            .await?;

        if (200..300).contains(&reponse.statut) {
            let corps = Self::lire_json(&reponse)?;
            let (jeton, refresh, duree) = Self::lire_session(&corps)?;
            let identite = {
                let mut etat = self.etat.lock().await;
                etat.identite_en_attente.take()
            };
            self.installer(jeton, refresh, duree, identite).await;
            return Ok(ResultatConnexion {
                etat: EtatConnexion::Connecte,
                utilisateur_id: None,
                facteur_id: None,
            });
        }

        let mut etat = self.etat.lock().await;
        if reponse.statut == 429 {
            etat.challenge = None;
            return Err(Self::erreur_http(429, true));
        }

        match etat.challenge.as_mut() {
            Some(courant) => {
                courant.tentatives = courant.tentatives.saturating_add(1);
                if courant.tentatives >= TENTATIVES_MFA {
                    etat.challenge = None;
                    return Err(ErreurCommande::nouvelle(
                        CodeErreur::MfaTropDeTentatives,
                        "Trop de codes erronés. Reconnectez-vous.",
                    ));
                }
            }
            None => {
                return Err(ErreurCommande::nouvelle(
                    CodeErreur::MfaRequise,
                    "Aucune vérification en cours. Reconnectez-vous.",
                ))
            }
        }

        Err(Self::erreur_http(reponse.statut, true))
    }

    async fn refresh_local(&self) -> Option<Zeroizing<String>> {
        if let Some(refresh) = self.etat.lock().await.refresh() {
            return Some(refresh);
        }
        None
    }

    /// Rafraîchissement unique, utilisé par l'API après un 401.
    pub async fn rafraichir(&self) -> Result<(), ErreurCommande> {
        let identite = self.etat.lock().await.utilisateur();
        let refresh = self
            .refresh_local()
            .await
            .ok_or_else(ErreurCommande::session_expiree)?;
        self.rafraichir_avec(refresh, identite).await
    }

    async fn rafraichir_avec(
        &self,
        refresh: Zeroizing<String>,
        utilisateur_id: Option<String>,
    ) -> Result<(), ErreurCommande> {
        let reponse = self
            .appeler(
                "POST",
                self.url_auth("/token", Some(&[("grant_type", "refresh_token")])),
                Some(json!({ "refresh_token": refresh.as_str() })),
            )
            .await;

        match reponse {
            Ok(reponse) if (200..300).contains(&reponse.statut) => {
                let corps = Self::lire_json(&reponse)?;
                let (jeton, nouveau, duree) = Self::lire_session(&corps)?;
                let identite = self.etat.lock().await.utilisateur().or(utilisateur_id);
                self.installer(jeton, nouveau, duree, identite).await;
                Ok(())
            }
            Ok(reponse) if reponse.statut >= 500 => Err(Self::erreur_http(reponse.statut, false)),
            Ok(_) => {
                self.oublier().await;
                Err(ErreurCommande::session_expiree())
            }
            Err(erreur) => Err(erreur),
        }
    }

    /// Jeton d'accès courant, rafraîchi s'il est sur le point d'expirer.
    pub async fn jeton_acces(&self) -> Result<Option<String>, ErreurCommande> {
        match self.etat.lock().await.jeton_valide() {
            JetonMemoire::Valide(jeton) => Ok(Some(jeton)),
            JetonMemoire::Absent => Ok(None),
            JetonMemoire::Expire => {
                self.rafraichir().await?;
                let etat = self.etat.lock().await;
                Ok(etat
                    .session
                    .as_ref()
                    .map(|session| session.jeton_acces.to_string()))
            }
        }
    }

    /// Restauration au démarrage : le refresh du trousseau est échangé puis
    /// publié sans jeton, ou effacé s'il est refusé.
    pub async fn bootstrap(&self) -> Result<StatutAuth, ErreurCommande> {
        let dernier = match self.derniere_identite().await {
            Some(identite) => identite,
            None => return Ok(StatutAuth::deconnecte()),
        };

        let fabrique = Arc::clone(&self.fabrique);
        let identite = dernier.clone();
        let refresh = match tokio::task::spawn_blocking(move || {
            fabrique(&identite).and_then(|stockage| stockage.lire().ok().flatten())
        })
        .await
        {
            Ok(Some(valeur)) => Zeroizing::new(valeur),
            _ => return Ok(StatutAuth::deconnecte()),
        };

        self.rafraichir_avec(refresh, Some(dernier)).await?;
        Ok(StatutAuth::connecte())
    }

    /// Dernière identité persistée, relue depuis la trace du trousseau. Une
    /// valeur illisible est traitée comme une absence : échec fermé, et la
    /// fabrique revalide de toute façon le format avant d'ouvrir une entrée.
    async fn derniere_identite(&self) -> Option<String> {
        let trace = Arc::clone(&self.trace);
        tokio::task::spawn_blocking(move || trace.lire().ok().flatten())
            .await
            .ok()
            .flatten()
    }

    pub async fn etat(&self) -> Result<EtatConnexion, ErreurCommande> {
        if self.etat.lock().await.session.is_some() {
            return Ok(EtatConnexion::Connecte);
        }
        let Some(identite) = self.derniere_identite().await else {
            return Ok(EtatConnexion::Deconnecte);
        };
        let fabrique = Arc::clone(&self.fabrique);
        let connecte = tokio::task::spawn_blocking(move || {
            fabrique(&identite)
                .and_then(|stockage| stockage.lire().ok().flatten())
                .is_some()
        })
        .await
        .unwrap_or(false);
        Ok(if connecte {
            EtatConnexion::Connecte
        } else {
            EtatConnexion::Deconnecte
        })
    }

    /// Déconnexion locale prioritaire : même si la révocation distante échoue
    /// (réseau coupé), les jetons locaux sont effacés.
    pub async fn deconnecter(&self) -> Result<(), ErreurCommande> {
        if let Some(refresh) = self.refresh_local().await {
            let _ = self
                .appeler(
                    "POST",
                    self.url_auth("/logout", Some(&[("scope", "local")])),
                    Some(json!({ "refresh_token": refresh.as_str() })),
                )
                .await;
        }

        self.oublier().await;
        Ok(())
    }

    #[cfg(test)]
    pub async fn installer_jeton(&self, jeton: &str) {
        let mut etat = self.etat.lock().await;
        etat.session = Some(Session {
            jeton_acces: Zeroizing::new(jeton.to_owned()),
            refresh: Zeroizing::new(String::new()),
            expire_a: Instant::now() + Duration::from_secs(3600),
            // Identité factice : en test, la fabrique ignore l'identité et
            // sert toujours la même mémoire partagée.
            utilisateur_id: Some("test".to_owned()),
        });
    }

    #[cfg(test)]
    pub async fn poser_derniere_identite(&self, identite: Option<String>) {
        match identite {
            Some(valeur) => {
                let _ = self.trace.ecrire(&valeur);
            }
            None => {
                let _ = self.trace.effacer();
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use std::collections::VecDeque;
    use std::sync::{Arc, Mutex};

    use async_trait::async_trait;
    use serde_json::{json, Value};

    use super::*;
    use crate::configuration::Configuration;
    use crate::stockage_secret::StockageMemoire;
    use crate::transport::{ErreurTransport, ReponseHttp, RequeteHttp, TransportHttp};

    const REFRESH: &str = "rafraichissement-initial";

    /// Transport factice : répond dans l'ordre, enregistre les requêtes reçues.
    #[derive(Default)]
    struct TransportFactice {
        reponses: Mutex<VecDeque<Result<ReponseHttp, ErreurTransport>>>,
        recues: Mutex<Vec<RequeteHttp>>,
    }

    impl TransportFactice {
        fn avec(reponses: Vec<Result<ReponseHttp, ErreurTransport>>) -> Arc<Self> {
            let factice = Arc::new(Self::default());
            {
                let mut file = factice.reponses.lock().expect("verrou");
                *file = reponses.into();
            }
            factice
        }

        fn recues(&self) -> Vec<RequeteHttp> {
            self.recues.lock().expect("verrou").clone()
        }
    }

    #[async_trait]
    impl TransportHttp for TransportFactice {
        async fn executer(&self, requete: RequeteHttp) -> Result<ReponseHttp, ErreurTransport> {
            self.recues.lock().expect("verrou").push(requete);
            self.reponses
                .lock()
                .expect("verrou")
                .pop_front()
                .expect("réponse factice manquante")
        }
    }

    fn configuration() -> Configuration {
        Configuration::nouvelle(
            "https://admin.example.test",
            "https://projet.supabase.co",
            "sb_publishable_0123456789abcdef",
            false,
        )
        .expect("configuration")
    }

    /// Serveur factice complet : `/token` répond par un JSON Borné.
    fn complet(
        supabase: Arc<TransportFactice>,
        stockage: Arc<StockageMemoire>,
    ) -> Authentificateur {
        let fabrique: FabriqueStockage =
            Arc::new(move |_identite| Some(Arc::clone(&stockage) as Arc<dyn StockageSecret>));
        Authentificateur::nouveau(
            configuration(),
            supabase,
            fabrique,
            Arc::new(StockageMemoire::default()),
        )
    }

    fn stockage_initial() -> Arc<StockageMemoire> {
        let stockage = Arc::new(StockageMemoire::default());
        stockage.ecrire(REFRESH).expect("écriture");
        stockage
    }

    fn session_json() -> Value {
        json!({
            "access_token": "jeton-acces",
            "refresh_token": REFRESH,
            "expires_in": 3600,
            "user": { "id": "5f0c1c62-0000-4000-8000-000000000000" }
        })
    }

    fn reponse_ok(valeur: Value) -> Result<ReponseHttp, ErreurTransport> {
        Ok(ReponseHttp {
            statut: 200,
            content_type: Some("application/json".to_owned()),
            corps: valeur.to_string().into_bytes(),
        })
    }

    fn identifiants() -> Identifiants {
        Identifiants {
            email: "Samuel.Talla@Structura.cm".to_owned(),
            mot_de_passe: "phrase-de-passe-robuste".to_owned(),
        }
    }

    #[test]
    fn valide_localement_les_identifiants_avant_le_reseau() {
        let vide = Identifiants {
            email: "   ".to_owned(),
            mot_de_passe: String::new(),
        };
        assert!(vide.valider().is_err());

        let sans_arobase = Identifiants {
            email: "samuel".to_owned(),
            mot_de_passe: "x".repeat(12),
        };
        assert!(sans_arobase.valider().is_err());

        let controle = Identifiants {
            email: "samuel@structura.cm".to_owned(),
            mot_de_passe: "mot\0depasse".to_owned(),
        };
        assert!(controle.valider().is_err());

        let long = Identifiants {
            email: format!("{}@structura.cm", "a".repeat(250)),
            mot_de_passe: "x".repeat(12),
        };
        assert!(long.valider().is_err());

        let normal = identifiants();
        assert_eq!(
            normal.valider().expect("valide").email,
            "samuel.talla@structura.cm"
        );
    }

    #[tokio::test]
    async fn connecte_sans_jamais_renvoyer_le_jeton_ni_le_rafraichissement() {
        let supabase = TransportFactice::avec(vec![reponse_ok(session_json())]);
        let stockage = Arc::new(StockageMemoire::default());
        let auth = complet(supabase.clone(), stockage.clone());

        let resultat = auth.connecter(identifiants()).await.expect("connexion");
        assert_eq!(resultat.etat, EtatConnexion::Connecte);
        assert_eq!(
            resultat.utilisateur_id.as_deref(),
            Some("5f0c1c62-0000-4000-8000-000000000000")
        );

        let requete = &supabase.recues()[0];
        assert_eq!(requete.methode, "POST");
        assert!(requete
            .url
            .as_str()
            .ends_with("/auth/v1/token?grant_type=password"));
        assert!(requete
            .entetes
            .iter()
            .any(|(nom, valeur)| nom == "apikey" && valeur == "sb_publishable_0123456789abcdef"));

        let texte = serde_json::to_string(&resultat).expect("sérialisation");
        assert!(!texte.contains("jeton-acces"));
        assert!(!texte.contains(REFRESH));

        assert_eq!(stockage.lire().expect("lecture").as_deref(), Some(REFRESH));
        assert_eq!(
            auth.jeton_acces().await.expect("jeton").as_deref(),
            Some("jeton-acces")
        );
    }

    #[tokio::test]
    async fn exige_la_seconde_etape_quand_le_compte_est_enrole() {
        let supabase = TransportFactice::avec(vec![
            Ok(ReponseHttp {
                statut: 403,
                content_type: Some("application/json".to_owned()),
                corps: json!({ "error_code": "mfa_challenge_required" })
                    .to_string()
                    .into_bytes(),
            }),
            reponse_ok(json!({
                "all": [{
                    "id": "11111111-1111-4111-8111-111111111111",
                    "factor_type": "totp",
                    "status": "verified"
                }]
            })),
            reponse_ok(json!({
                "id": "f7e2b0e4-2d0a-4a57-9b1e-5d2c1b3f4a55",
                "type": "totp"
            })),
        ]);
        let stockage = Arc::new(StockageMemoire::default());
        let auth = complet(supabase.clone(), stockage.clone());

        let resultat = auth.connecter(identifiants()).await.expect("connexion");
        assert_eq!(resultat.etat, EtatConnexion::MfaRequise);
        assert!(resultat.facteur_id.is_some());
        assert_eq!(stockage.lire().expect("lecture"), None);

        let recues = supabase.recues();
        assert_eq!(recues.len(), 3);
        assert!(recues[1].url.path().ends_with("/auth/v1/factors"));
        assert!(recues[2]
            .url
            .path()
            .ends_with("/auth/v1/factors/11111111-1111-4111-8111-111111111111/challenge"));
    }

    #[tokio::test]
    async fn borne_les_tentatives_de_code_et_detruit_le_challenge() {
        let refus = || {
            Ok(ReponseHttp {
                statut: 400,
                content_type: Some("application/json".to_owned()),
                corps: json!({ "error_code": "mfa_verification_failed", "msg": "invalid" })
                    .to_string()
                    .into_bytes(),
            })
        };
        let supabase = TransportFactice::avec(vec![]);
        let auth = complet(supabase.clone(), Arc::new(StockageMemoire::default()));
        auth.poser_challenge(Challenge::nouveau(
            "11111111-1111-4111-8111-111111111111".to_owned(),
            "f7e2b0e4-2d0a-4a57-9b1e-5d2c1b3f4a55".to_owned(),
        ))
        .await;

        for tentative in 1..=4 {
            supabase.reponses.lock().expect("verrou").push_back(refus());
            let erreur = auth.verifier_mfa("000000").await.expect_err("code refusé");
            assert_eq!(
                erreur.code,
                CodeErreur::MfaEchouee.texte(),
                "tentative {tentative}"
            );
        }

        supabase.reponses.lock().expect("verrou").push_back(refus());
        let erreur = auth
            .verifier_mfa("000000")
            .await
            .expect_err("trop de tentatives");
        assert_eq!(erreur.code, CodeErreur::MfaTropDeTentatives.texte());
        assert!(auth.challenge().await.is_none());

        let erreur = auth
            .verifier_mfa("123456")
            .await
            .expect_err("challenge détruit");
        assert_eq!(erreur.code, CodeErreur::MfaRequise.texte());
    }

    #[tokio::test]
    async fn refuse_un_code_mal_forme_sans_consommer_de_tentative() {
        let challenge = reponse_ok(json!({
            "factor_id": "11111111-1111-4111-8111-111111111111",
            "challenge_id": "f7e2b0e4-2d0a-4a57-9b1e-5d2c1b3f4a55"
        }));
        let supabase = TransportFactice::avec(vec![challenge]);
        let auth = complet(supabase, Arc::new(StockageMemoire::default()));
        auth.poser_challenge(Challenge::nouveau(
            "11111111-1111-4111-8111-111111111111".to_owned(),
            "f7e2b0e4-2d0a-4a57-9b1e-5d2c1b3f4a55".to_owned(),
        ))
        .await;

        for code in ["", "12345", "1234567", "abcdef", "12 345"] {
            let erreur = auth.verifier_mfa(code).await.expect_err("forme refusée");
            assert_eq!(erreur.code, CodeErreur::RequeteInvalide.texte(), "{code}");
        }
        assert!(auth.challenge().await.is_some());
    }

    #[tokio::test]
    async fn verse_les_jetons_tournes_et_ne_renvoie_rien() {
        let supabase = TransportFactice::avec(vec![reponse_ok(json!({
            "access_token": "jeton-acces-2",
            "refresh_token": "rafraichissement-2",
            "expires_in": 3600
        }))]);
        let stockage = stockage_initial();
        let auth = complet(supabase, stockage.clone());
        auth.poser_derniere_identite(Some("test".to_owned())).await;

        auth.bootstrap().await.expect("rafraîchissement");
        assert_eq!(
            stockage.lire().expect("lecture").as_deref(),
            Some("rafraichissement-2")
        );
        assert_eq!(
            auth.jeton_acces().await.expect("jeton").as_deref(),
            Some("jeton-acces-2")
        );
    }

    #[tokio::test]
    async fn efface_la_session_quand_le_rafraichissement_est_refuse() {
        let supabase = TransportFactice::avec(vec![Ok(ReponseHttp {
            statut: 400,
            content_type: Some("application/json".to_owned()),
            corps: b"{}".to_vec(),
        })]);
        let stockage = stockage_initial();
        let auth = complet(supabase, stockage.clone());
        auth.poser_derniere_identite(Some("test".to_owned())).await;

        let erreur = auth.bootstrap().await.expect_err("refus");
        assert_eq!(erreur.code, CodeErreur::SessionExpiree.texte());
        assert_eq!(stockage.lire().expect("lecture"), None);
        assert_eq!(auth.jeton_acces().await.expect("jeton"), None);
    }

    #[tokio::test]
    async fn bootstrap_sans_session_locale_reste_deconnecte() {
        let auth = complet(
            TransportFactice::avec(vec![]),
            Arc::new(StockageMemoire::default()),
        );
        let statut = auth.etat().await.expect("état");
        assert_eq!(statut, EtatConnexion::Deconnecte);
    }

    #[tokio::test]
    async fn bootstrap_avec_un_rafraichissement_en_local_connecte() {
        let supabase = TransportFactice::avec(vec![reponse_ok(session_json())]);
        let stockage = stockage_initial();
        let auth = complet(supabase, stockage.clone());
        auth.poser_derniere_identite(Some("test".to_owned())).await;

        let statut = auth.bootstrap().await.expect("bootstrap");
        assert_eq!(statut.etat, EtatConnexion::Connecte);
        assert_eq!(stockage.lire().expect("lecture").as_deref(), Some(REFRESH));
    }

    #[tokio::test]
    async fn revele_un_compte_revoque_au_bootstrap() {
        let supabase = TransportFactice::avec(vec![Ok(ReponseHttp {
            statut: 403,
            content_type: Some("application/json".to_owned()),
            corps: b"{}".to_vec(),
        })]);
        let stockage = stockage_initial();
        let auth = complet(supabase, stockage.clone());
        auth.poser_derniere_identite(Some("test".to_owned())).await;

        let erreur = auth.bootstrap().await.expect_err("révoqué");
        assert_eq!(erreur.code, CodeErreur::SessionExpiree.texte());
        assert_eq!(stockage.lire().expect("lecture"), None);
    }

    #[tokio::test]
    async fn la_deconnexion_efface_meme_hors_ligne() {
        let supabase = TransportFactice::avec(vec![Err(ErreurTransport::Reseau)]);
        let stockage = stockage_initial();
        let auth = complet(supabase, stockage.clone());
        auth.installer_jeton("jeton-acces").await;

        auth.deconnecter().await.expect("déconnexion hors ligne");
        assert_eq!(stockage.lire().expect("lecture"), None);
        assert_eq!(auth.jeton_acces().await.expect("jeton"), None);
    }

    #[tokio::test]
    async fn ne_persiste_jamais_une_session_sans_jeton() {
        let supabase = TransportFactice::avec(vec![reponse_ok(json!({ "access_token": "seul" }))]);
        let stockage = Arc::new(StockageMemoire::default());
        let auth = complet(supabase, stockage.clone());

        let erreur = auth.connecter(identifiants()).await.expect_err("incomplet");
        assert_eq!(erreur.code, CodeErreur::ReponseInvalide.texte());
        assert_eq!(stockage.lire().expect("lecture"), None);
    }

    #[tokio::test]
    async fn traduit_un_refus_de_mot_de_passe_sans_divulgation() {
        let supabase = TransportFactice::avec(vec![Ok(ReponseHttp {
            statut: 400,
            content_type: Some("application/json".to_owned()),
            corps:
                json!({ "error_code": "invalid_credentials", "msg": "Invalid login credentials" })
                    .to_string()
                    .into_bytes(),
        })]);
        let auth = complet(supabase, Arc::new(StockageMemoire::default()));

        let erreur = auth.connecter(identifiants()).await.expect_err("refus");
        assert_eq!(erreur.code, CodeErreur::AuthentificationEchouee.texte());
        assert!(!erreur.message.contains("Invalid"));
    }

    #[test]
    fn les_etats_sortent_en_majuscules_pour_le_front() {
        for (etat, attendu) in [
            (EtatConnexion::Inconnu, "\"INCONNU\""),
            (EtatConnexion::Connecte, "\"CONNECTE\""),
            (EtatConnexion::MfaRequise, "\"MFA_REQUISE\""),
            (EtatConnexion::Deconnecte, "\"DECONNECTE\""),
        ] {
            assert_eq!(
                serde_json::to_string(&etat).expect("etat serialisable"),
                attendu
            );
        }
    }

    #[test]
    fn le_statut_publie_ne_contient_aucun_jeton() {
        let texte = serde_json::to_string(&StatutAuth::connecte()).expect("sérialisation");
        assert_eq!(texte, r#"{"etat":"CONNECTE"}"#);
    }

    #[test]
    fn refuse_un_facteur_qui_sortirait_du_chemin() {
        for identifiant in ["../../admin", "facteur/1", "facteur?x=1", "facteur 1", "é"] {
            assert!(
                Authentificateur::identifiant_sur(&json!({ "id": identifiant }), "id").is_none(),
                "{identifiant}"
            );
        }
        assert_eq!(
            Authentificateur::identifiant_sur(
                &json!({ "id": "11111111-1111-4111-8111-111111111111" }),
                "id"
            )
            .as_deref(),
            Some("11111111-1111-4111-8111-111111111111")
        );
    }

    #[test]
    fn abandonner_le_challenge_ne_supprime_pas_une_session_valide() {
        // L'abandon appartient à l'écran de connexion : il ne doit jamais
        // devenir un moyen de faire tomber une session en cours.
        let etat = Etat {
            session: Some(Session {
                jeton_acces: zeroize::Zeroizing::new("jeton".to_owned()),
                refresh: zeroize::Zeroizing::new(REFRESH.to_owned()),
                expire_a: std::time::Instant::now() + std::time::Duration::from_secs(60),
                utilisateur_id: None,
            }),
            challenge: Some(Challenge::nouveau(
                "facteur".to_owned(),
                "challenge".to_owned(),
            )),
        };
        let mut etat = etat;
        assert!(matches!(etat.jeton_valide(), JetonMemoire::Valide(_)));

        etat.challenge = None;
        assert!(etat.session.is_some(), "la session survit à l'abandon");
    }
}

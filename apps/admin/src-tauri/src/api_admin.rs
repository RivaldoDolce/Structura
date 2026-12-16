//! Passerelle authentifiée vers l'API admin.
//!
//! Le WebView n'obtient jamais le jeton d'accès : il demande une opération
//! HTTP décrite par une méthode et un chemin, le Rust valide la demande,
//! ajoute `Authorization: Bearer`, et renvoie uniquement le JSON de l'API. Un
//! proxy sans bornes deviendrait un SSRF ; tout ce qui n'est pas une route
//! interne bien formée est refusé avant tout accès réseau.

use std::sync::Arc;
use std::time::Duration;

use serde::{Deserialize, Serialize};
use url::Url;

use crate::authentification::Authentificateur;
use crate::configuration::Configuration;
use crate::erreur::{CodeErreur, ErreurCommande};
use crate::transport::{RequeteHttp, TransportHttp};

/// Méthodes acceptées par la passerelle : les routes admin n'exposent que
/// ces verbes.
const METHODES: [&str; 4] = ["GET", "POST", "PATCH", "DELETE"];

/// Préfixe obligatoire : la passerelle ne peut pas viser une route publique.
const PREFIXE: &str = "/api/";

const CHEMIN_MAX: usize = 512;
const CORPS_MAX: usize = 1024 * 1024;
const CLE_IDEMPOTENCE_MAX: usize = 128;
const DELAI_MAX_MS: u64 = 30_000;
const DELAI_DEFAUT_MS: u64 = 20_000;

/// Demande d'opération adressée par le WebView.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct DemandeApi {
    pub methode: String,
    pub chemin: String,
    pub corps: Option<String>,
    pub cle_idempotence: Option<String>,
    pub delai_ms: Option<u64>,
}

/// Réponse remise au WebView : statut, JSON et identifiant de corrélation.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReponseApi {
    pub statut: u16,
    pub corps: serde_json::Value,
    pub identifiant_requete: Option<String>,
}

/// Chemin validé : une suite de segments sûrs, sans traversée ni encodage.
pub fn valider_chemin(chemin: &str) -> Result<String, ErreurCommande> {
    if chemin.len() > CHEMIN_MAX
        || !chemin.starts_with(PREFIXE)
        || chemin.contains("//")
        || chemin.contains('?')
        || chemin.contains('#')
        || chemin.contains('\\')
        || chemin.chars().any(char::is_control)
    {
        return Err(ErreurCommande::requete("Chemin d'API invalide."));
    }

    if chemin.ends_with('/') {
        return Err(ErreurCommande::requete("Chemin d'API invalide."));
    }

    for segment in chemin[PREFIXE.len()..].split('/') {
        let valide = !segment.is_empty()
            && segment != "."
            && segment != ".."
            && segment
                .chars()
                .all(|caractere| caractere.is_ascii_alphanumeric() || "-._~".contains(caractere));
        if !valide {
            return Err(ErreurCommande::requete("Chemin d'API invalide."));
        }
    }

    Ok(chemin.to_owned())
}

/// Clé d'idempotence : un identifiant opaque, borné, jamais réinterprété.
pub fn valider_cle_idempotence(cle: &str) -> Result<String, ErreurCommande> {
    let valide = !cle.is_empty()
        && cle.len() <= CLE_IDEMPOTENCE_MAX
        && cle
            .chars()
            .all(|caractere| caractere.is_ascii_alphanumeric() || "-_.:~".contains(caractere));
    if !valide {
        return Err(ErreurCommande::requete("Clé d'idempotence invalide."));
    }
    Ok(cle.to_owned())
}

pub struct PasserelleApi {
    configuration: Configuration,
    transport: Arc<dyn TransportHttp>,
    authentification: Arc<Authentificateur>,
}

impl PasserelleApi {
    pub fn nouveau(
        configuration: Configuration,
        transport: Arc<dyn TransportHttp>,
        authentification: Arc<Authentificateur>,
    ) -> Self {
        Self {
            configuration,
            transport,
            authentification,
        }
    }

    /// Compose l'URL finale et vérifie que la résolution n'a rien déplacé :
    /// même origine, même chemin, aucune requête.
    fn url(&self, chemin: &str) -> Result<Url, ErreurCommande> {
        let base = self.configuration.api();
        let url = base
            .join(chemin)
            .map_err(|_| ErreurCommande::requete("Chemin d'API invalide."))?;
        if url.origin() != base.origin() || url.path() != chemin || url.query().is_some() {
            return Err(ErreurCommande::requete("Chemin d'API invalide."));
        }
        Ok(url)
    }

    /// Exécute une opération pour un jeton déjà obtenu. Séparé pour que la
    /// relance après 401 ne puisse jamais boucler.
    async fn executer_avec(
        &self,
        demande: &DemandeApi,
        chemin: &str,
        jeton: &str,
    ) -> Result<ReponseApi, ErreurCommande> {
        let mut entetes = vec![
            ("Accept".to_owned(), "application/json".to_owned()),
            ("Authorization".to_owned(), format!("Bearer {jeton}")),
        ];
        if let Some(cle) = &demande.cle_idempotence {
            entetes.push(("Idempotency-Key".to_owned(), cle.clone()));
        }
        if demande.corps.is_some() {
            entetes.push(("Content-Type".to_owned(), "application/json".to_owned()));
        }

        let reponse = self
            .transport
            .executer(RequeteHttp {
                methode: demande.methode.clone(),
                url: self.url(chemin)?,
                entetes,
                corps: demande.corps.clone().map(String::into_bytes),
                delai: Duration::from_millis(
                    demande
                        .delai_ms
                        .unwrap_or(DELAI_DEFAUT_MS)
                        .min(DELAI_MAX_MS),
                ),
            })
            .await
            .map_err(ErreurCommande::depuis_transport)?;

        let identifiant_requete = None;
        let corps = if reponse.corps.is_empty() {
            serde_json::Value::Null
        } else {
            serde_json::from_slice(&reponse.corps).map_err(|_| {
                ErreurCommande::nouvelle(
                    CodeErreur::ReponseInvalide,
                    "L'API a renvoyé une réponse illisible.",
                )
            })?
        };

        Ok(ReponseApi {
            statut: reponse.statut,
            corps,
            identifiant_requete,
        })
    }

    /// Valide la demande, obtient un jeton et exécute. Sur 401, une seule
    /// relance : un second refus signifie une session révoquée, pas une
    /// expiration.
    pub async fn executer(&self, demande: DemandeApi) -> Result<ReponseApi, ErreurCommande> {
        let methode = demande.methode.to_ascii_uppercase();
        if !METHODES.contains(&methode.as_str()) {
            return Err(ErreurCommande::nouvelle(
                CodeErreur::OperationRefusee,
                "Méthode HTTP non autorisée.",
            ));
        }
        let demande = DemandeApi {
            methode,
            corps: demande.corps,
            cle_idempotence: match demande.cle_idempotence {
                Some(cle) => Some(valider_cle_idempotence(&cle)?),
                None => None,
            },
            ..demande
        };

        if let Some(corps) = &demande.corps {
            if corps.is_empty() || corps.len() > CORPS_MAX {
                return Err(ErreurCommande::requete("Corps de requête invalide."));
            }
            serde_json::from_str::<serde_json::Value>(corps).map_err(|_| {
                ErreurCommande::requete("Le corps de la requête doit être un objet JSON.")
            })?;
        }

        let chemin = valider_chemin(&demande.chemin)?;

        let jeton = self
            .authentification
            .jeton_acces()
            .await?
            .ok_or_else(ErreurCommande::session_expiree)?;

        let reponse = self.executer_avec(&demande, &chemin, &jeton).await?;
        if reponse.statut != 401 {
            return Ok(reponse);
        }

        self.authentification.rafraichir().await?;
        let jeton = self
            .authentification
            .jeton_acces()
            .await?
            .ok_or_else(ErreurCommande::session_expiree)?;
        let reponse = self.executer_avec(&demande, &chemin, &jeton).await?;

        if reponse.statut == 401 {
            self.authentification.deconnecter().await?;
            return Err(ErreurCommande::session_expiree());
        }

        Ok(reponse)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::tests_support::{
        configuration, json_ok, passerelle_connectee, passerelle_deconnectee, TransportFactice,
    };
    use crate::transport::{ErreurTransport, ReponseHttp};

    fn demande(methode: &str, chemin: &str) -> DemandeApi {
        DemandeApi {
            methode: methode.to_owned(),
            chemin: chemin.to_owned(),
            corps: None,
            cle_idempotence: None,
            delai_ms: None,
        }
    }

    #[test]
    fn refuse_tout_chemin_qui_sort_de_la_zone_admin() {
        for chemin in [
            "",
            "/",
            "/api",
            "/api/",
            "/api//chantiers",
            "/api/../../etc/passwd",
            "/api/chantiers/../devis",
            "/api/./chantiers",
            "/api/chantiers?x=1",
            "/api/chantiers#frag",
            "/api/ch%2Fantiers",
            "/api/chantiers/%2e%2e",
            "/api/chantiers ",
            "/API/chantiers",
            "https://exemple.test/api/chantiers",
            "api/chantiers",
            "/api/chantiers/",
            "/api/ch antiers",
        ] {
            assert!(valider_chemin(chemin).is_err(), "{chemin}");
        }
    }

    #[test]
    fn accepte_les_chemins_admin_attendus() {
        for chemin in [
            "/api/admin/chantiers",
            "/api/admin/chantiers/123e4567-e89b-12d3-a456-426614174000",
            "/api/admin/devis",
            "/api/chantiers/123e4567-e89b-12d3-a456-426614174000/avancement",
        ] {
            assert_eq!(valider_chemin(chemin).expect("chemin valide"), chemin);
        }
    }

    #[test]
    fn borne_et_valide_la_cle_d_idempotence() {
        assert!(valider_cle_idempotence("").is_err());
        assert!(valider_cle_idempotence(&"a".repeat(CLE_IDEMPOTENCE_MAX + 1)).is_err());
        assert!(valider_cle_idempotence("cle avec espaces").is_err());
        assert!(valider_cle_idempotence("cle\ninjectee").is_err());
        assert_eq!(
            valider_cle_idempotence("8f5b3c2a-1e4d-4b7a-9c6f-0d1e2f3a4b5c").expect("clé"),
            "8f5b3c2a-1e4d-4b7a-9c6f-0d1e2f3a4b5c"
        );
    }

    #[tokio::test]
    async fn refuse_une_methode_hors_perimetre_avant_reseau() {
        let transport = TransportFactice::avec(vec![]);
        let passerelle = passerelle_connectee(transport.clone()).await;
        for methode in ["PUT", "TRACE", "CONNECT", "OPTIONS", ""] {
            let erreur = passerelle
                .executer(demande(methode, "/api/admin/chantiers"))
                .await
                .expect_err("méthode refusée");
            assert_eq!(
                erreur.code,
                CodeErreur::OperationRefusee.texte(),
                "{methode}"
            );
        }
        assert!(transport.recues().is_empty());
    }

    #[tokio::test]
    async fn refuse_un_corps_non_json_ou_trop_gros() {
        let transport = TransportFactice::avec(vec![]);
        let passerelle = passerelle_connectee(transport.clone()).await;

        let mut non_json = demande("POST", "/api/admin/chantiers");
        non_json.corps = Some("pas du json".to_owned());
        assert_eq!(
            passerelle.executer(non_json).await.expect_err("corps").code,
            CodeErreur::RequeteInvalide.texte()
        );

        let mut vide = demande("POST", "/api/admin/chantiers");
        vide.corps = Some(String::new());
        assert!(passerelle.executer(vide).await.is_err());

        let mut enorme = demande("POST", "/api/admin/chantiers");
        enorme.corps = Some(format!("{{\"a\":\"{}\"}}", "x".repeat(CORPS_MAX)));
        assert!(passerelle.executer(enorme).await.is_err());

        assert!(transport.recues().is_empty());
    }

    #[tokio::test]
    async fn refuse_quand_aucune_session_n_existe() {
        let transport = TransportFactice::avec(vec![]);
        let passerelle = passerelle_deconnectee(transport.clone());
        let erreur = passerelle
            .executer(demande("GET", "/api/admin/chantiers"))
            .await
            .expect_err("sans session");
        assert_eq!(erreur.code, CodeErreur::SessionExpiree.texte());
        assert!(transport.recues().is_empty());
    }

    #[tokio::test]
    async fn porte_le_jeton_et_la_cle_d_idempotence_sans_les_renvoyer() {
        let transport = TransportFactice::avec(vec![json_ok(
            200,
            serde_json::json!({ "ok": true, "data": [] }),
        )]);
        let passerelle = passerelle_connectee(transport.clone()).await;

        let mut demande = demande("POST", "/api/admin/chantiers");
        demande.corps = Some("{\"nom\":\"Villa Mballa\"}".to_owned());
        demande.cle_idempotence = Some("8f5b3c2a-1e4d-4b7a-9c6f-0d1e2f3a4b5c".to_owned());

        let reponse = passerelle.executer(demande).await.expect("exécution");
        assert_eq!(reponse.statut, 200);
        assert_eq!(reponse.corps["ok"], true);

        let recues = transport.recues();
        assert_eq!(recues.len(), 1);
        let envoyee = &recues[0];
        assert_eq!(
            envoyee.url.as_str(),
            "https://admin.example.test/api/admin/chantiers"
        );
        assert_eq!(envoyee.methode, "POST");
        let entete = |nom: &str| {
            envoyee
                .entetes
                .iter()
                .find(|(cle, _)| cle == nom)
                .map(|(_, valeur)| valeur.clone())
        };
        assert_eq!(
            entete("Authorization").as_deref(),
            Some("Bearer jeton-acces")
        );
        assert_eq!(
            entete("Idempotency-Key").as_deref(),
            Some("8f5b3c2a-1e4d-4b7a-9c6f-0d1e2f3a4b5c")
        );
        assert_eq!(entete("Content-Type").as_deref(), Some("application/json"));
        assert!(!envoyee
            .entetes
            .iter()
            .any(|(cle, valeur)| cle.eq_ignore_ascii_case("Cookie")
                || valeur.contains("rafraichissement-initial")));

        let texte = serde_json::to_string(&reponse).expect("sérialisation");
        assert!(!texte.contains("jeton-acces"));
    }

    #[tokio::test]
    async fn un_401_relance_une_seule_fois_apres_rafraichissement() {
        let transport = TransportFactice::avec(vec![
            json_ok(401, serde_json::json!({ "ok": false })),
            json_ok(
                200,
                serde_json::json!({ "ok": true, "data": { "id": "1" } }),
            ),
        ]);
        let (auth, supabase) = crate::tests_support::authentificateur_connecte().await;
        supabase.pousser(json_ok(
            200,
            serde_json::json!({
                "access_token": "jeton-renouvele",
                "refresh_token": "rafraichissement-2",
                "expires_in": 3600
            }),
        ));
        let passerelle = PasserelleApi::nouveau(configuration(), transport.clone(), auth);

        let reponse = passerelle
            .executer(demande("GET", "/api/admin/chantiers"))
            .await
            .expect("relance");
        assert_eq!(reponse.statut, 200);

        let recues = transport.recues();
        assert_eq!(recues.len(), 2);
        assert_eq!(
            recues[0]
                .entetes
                .iter()
                .find(|(cle, _)| cle == "Authorization")
                .map(|(_, valeur)| valeur.as_str()),
            Some("Bearer jeton-acces")
        );
        assert_eq!(
            recues[1]
                .entetes
                .iter()
                .find(|(cle, _)| cle == "Authorization")
                .map(|(_, valeur)| valeur.as_str()),
            Some("Bearer jeton-renouvele")
        );
    }

    #[tokio::test]
    async fn un_second_401_efface_la_session_sans_troisieme_appel() {
        let transport = TransportFactice::avec(vec![
            json_ok(401, serde_json::json!({ "ok": false })),
            json_ok(401, serde_json::json!({ "ok": false })),
        ]);
        let (auth, supabase) = crate::tests_support::authentificateur_connecte().await;
        let passerelle = PasserelleApi::nouveau(configuration(), transport.clone(), auth.clone());

        // Seule l'authentification tourne pendant cet appel : le
        // rafraîchissement est injecté juste après coup.
        let execution = passerelle.executer(demande("GET", "/api/admin/chantiers"));
        supabase.pousser(json_ok(
            200,
            serde_json::json!({
                "access_token": "jeton-renouvele",
                "refresh_token": "rafraichissement-2",
                "expires_in": 3600
            }),
        ));
        let erreur = execution.await.expect_err("session révoquée");
        assert_eq!(erreur.code, CodeErreur::SessionExpiree.texte());
        assert_eq!(transport.recues().len(), 2);
        assert_eq!(supabase.recues().len(), 3);
        assert_eq!(auth.jeton_acces().await.expect("jeton"), None);
    }

    #[tokio::test]
    async fn une_panne_de_transport_ne_renvoie_pas_de_detail() {
        let transport = TransportFactice::avec(vec![Err(ErreurTransport::Reseau)]);
        let passerelle = passerelle_connectee(transport).await;
        let erreur = passerelle
            .executer(demande("GET", "/api/admin/chantiers"))
            .await
            .expect_err("réseau");
        assert_eq!(erreur.code, CodeErreur::ReseauIndisponible.texte());
        assert!(!erreur.message.contains("admin.example.test"));
    }

    #[tokio::test]
    async fn une_reponse_illisible_est_refusee_sans_fuite() {
        let transport = TransportFactice::avec(vec![Ok(ReponseHttp {
            statut: 200,
            content_type: Some("text/html".to_owned()),
            corps: b"<html>proxy error at 10.0.0.2</html>".to_vec(),
        })]);
        let passerelle = passerelle_connectee(transport).await;
        let erreur = passerelle
            .executer(demande("GET", "/api/admin/chantiers"))
            .await
            .expect_err("illisible");
        assert_eq!(erreur.code, CodeErreur::ReponseInvalide.texte());
        assert!(!erreur.message.contains("10.0.0.2"));
    }
}

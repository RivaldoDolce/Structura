//! Doubles de test partagés entre modules.
//!
//! Un seul transport factice sert l'authentification et la passerelle : les
//! mêmes jetons sont donc exercés de bout en bout, sans serveur.

use std::collections::VecDeque;
use std::sync::{Arc, Mutex};

use async_trait::async_trait;
use serde_json::{json, Value};

use crate::api_admin::PasserelleApi;
use crate::authentification::{Authentificateur, FabriqueStockage, Identifiants};
use crate::configuration::Configuration;
use crate::stockage_secret::{StockageMemoire, StockageSecret};
use crate::transport::{ErreurTransport, ReponseHttp, RequeteHttp, TransportHttp};

/// Transport factice : répond dans l'ordre, enregistre les requêtes reçues.
pub struct TransportFactice {
    reponses: Mutex<VecDeque<Result<ReponseHttp, ErreurTransport>>>,
    recues: Mutex<Vec<RequeteHttp>>,
    defaut: Mutex<Result<ReponseHttp, ErreurTransport>>,
}

impl TransportFactice {
    pub fn avec(reponses: Vec<Result<ReponseHttp, ErreurTransport>>) -> Arc<Self> {
        Arc::new(Self {
            reponses: Mutex::new(reponses.into()),
            recues: Mutex::new(Vec::new()),
            defaut: Mutex::new(Err(ErreurTransport::Reseau)),
        })
    }

    pub fn recues(&self) -> Vec<RequeteHttp> {
        self.recues.lock().expect("verrou").clone()
    }

    /// Ajoute une réponse en fin de file : les tests décident du scénario au
    /// moment où il devient pertinent.
    pub fn pousser(&self, reponse: Result<ReponseHttp, ErreurTransport>) {
        self.reponses.lock().expect("verrou").push_back(reponse);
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
            .unwrap_or_else(|| self.defaut.lock().expect("verrou").clone())
    }
}

pub fn configuration() -> Configuration {
    Configuration::nouvelle(
        "https://admin.example.test",
        "https://projet.supabase.co",
        "sb_publishable_0123456789abcdef",
        false,
    )
    .expect("configuration")
}

pub fn json_ok(statut: u16, valeur: Value) -> Result<ReponseHttp, ErreurTransport> {
    Ok(ReponseHttp {
        statut,
        content_type: Some("application/json".to_owned()),
        corps: valeur.to_string().into_bytes(),
    })
}

pub fn session_json() -> Value {
    json!({
        "access_token": "jeton-acces",
        "refresh_token": "rafraichissement-initial",
        "expires_in": 3600
    })
}

/// Fabrique qui sert toujours la même double mémoire : suffisant pour les
/// tests de passerelle, où l'identité n'a pas de conséquence observable.
pub fn fabrique_memoire(stockage: Arc<StockageMemoire>) -> FabriqueStockage {
    Arc::new(move |_identite: &str| Some(Arc::clone(&stockage) as Arc<dyn StockageSecret>))
}

pub fn identifiants() -> Identifiants {
    Identifiants {
        email: "samuel.talla@structura.cm".to_owned(),
        mot_de_passe: "phrase-de-passe-robuste".to_owned(),
    }
}

/// Authentificateur connecté par le vrai flux, sur un Supabase factice.
pub async fn authentificateur_connecte() -> (Arc<Authentificateur>, Arc<TransportFactice>) {
    let supabase = TransportFactice::avec(vec![json_ok(200, session_json())]);
    let auth = Arc::new(Authentificateur::nouveau(
        configuration(),
        supabase.clone(),
        fabrique_memoire(Arc::new(StockageMemoire::default())),
        Arc::new(StockageMemoire::default()),
    ));
    auth.connecter(identifiants())
        .await
        .expect("connexion factice");
    (auth, supabase)
}

/// Passerelle adossée à une session valide.
pub async fn passerelle_connectee(transport: Arc<TransportFactice>) -> PasserelleApi {
    let (auth, _) = authentificateur_connecte().await;
    PasserelleApi::nouveau(configuration(), transport, auth)
}

pub fn passerelle_deconnectee(transport: Arc<TransportFactice>) -> PasserelleApi {
    let auth = Arc::new(Authentificateur::nouveau(
        configuration(),
        TransportFactice::avec(vec![]),
        fabrique_memoire(Arc::new(StockageMemoire::default())),
        Arc::new(StockageMemoire::default()),
    ));
    PasserelleApi::nouveau(configuration(), transport, auth)
}

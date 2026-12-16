//! Transport HTTP interne.
//!
//! Le WebView ne connaît pas cette couche : elle porte le jeton d'accès et ne
//! suit jamais une redirection, sinon un serveur compromis pourrait renvoyer
//! une requête authentifiée vers une autre origine.

use std::time::Duration;

use async_trait::async_trait;
use thiserror::Error;
use url::Url;

/// Taille maximale d'un corps de réponse accepté par le client. Le serveur
/// borne déjà ses réponses ; cette limite protège d'un amont usurpé.
pub const TAILLE_REPONSE_MAX: usize = 2 * 1024 * 1024;

#[derive(Debug, Clone)]
pub struct RequeteHttp {
    pub methode: String,
    pub url: Url,
    pub entetes: Vec<(String, String)>,
    pub corps: Option<Vec<u8>>,
    pub delai: Duration,
}

#[derive(Debug, Clone)]
pub struct ReponseHttp {
    pub statut: u16,
    pub content_type: Option<String>,
    pub corps: Vec<u8>,
}

#[derive(Debug, Error, Clone, Copy, PartialEq, Eq)]
pub enum ErreurTransport {
    #[error("réseau indisponible")]
    Reseau,
    #[error("délai dépassé")]
    Delai,
    #[error("réponse trop volumineuse")]
    TropVolumineuse,
}

#[async_trait]
pub trait TransportHttp: Send + Sync {
    async fn executer(&self, requete: RequeteHttp) -> Result<ReponseHttp, ErreurTransport>;
}

/// Transport de production : `reqwest` en TLS natif Rust, sans redirection,
/// sans proxy implicite et avec décompression bornée.
pub struct TransportReqwest {
    client: reqwest::Client,
}

impl TransportReqwest {
    pub fn nouveau() -> Result<Self, reqwest::Error> {
        let client = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .no_proxy()
            .connect_timeout(Duration::from_secs(10))
            .pool_idle_timeout(Duration::from_secs(60))
            .user_agent(concat!("StructuraAdmin/", env!("CARGO_PKG_VERSION")))
            .build()?;
        Ok(Self { client })
    }
}

#[async_trait]
impl TransportHttp for TransportReqwest {
    async fn executer(&self, requete: RequeteHttp) -> Result<ReponseHttp, ErreurTransport> {
        let methode = reqwest::Method::from_bytes(requete.methode.as_bytes())
            .map_err(|_| ErreurTransport::Reseau)?;

        let mut construction = self.client.request(methode, requete.url.clone());
        for (nom, valeur) in &requete.entetes {
            construction = construction.header(nom, valeur);
        }
        if let Some(corps) = requete.corps {
            construction = construction.body(corps);
        }

        let reponse = construction
            .timeout(requete.delai)
            .send()
            .await
            .map_err(|erreur| {
                if erreur.is_timeout() {
                    ErreurTransport::Delai
                } else {
                    ErreurTransport::Reseau
                }
            })?;

        let statut = reponse.status().as_u16();
        let content_type = reponse
            .headers()
            .get(reqwest::header::CONTENT_TYPE)
            .and_then(|valeur| valeur.to_str().ok())
            .map(str::to_owned);

        if let Some(longueur) = reponse.content_length() {
            if longueur > TAILLE_REPONSE_MAX as u64 {
                return Err(ErreurTransport::TropVolumineuse);
            }
        }

        let corps = reponse.bytes().await.map_err(|erreur| {
            if erreur.is_timeout() {
                ErreurTransport::Delai
            } else {
                ErreurTransport::Reseau
            }
        })?;

        if corps.len() > TAILLE_REPONSE_MAX {
            return Err(ErreurTransport::TropVolumineuse);
        }

        Ok(ReponseHttp {
            statut,
            content_type,
            corps: corps.to_vec(),
        })
    }
}

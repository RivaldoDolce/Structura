//! Shell Tauri du back-office Structura.
//!
//! Le backend métier reste distant et souverain : ce crate ne fait
//! qu'authentifier l'opérateur, garder ses jetons hors du WebView et relayer
//! des appels admin validés. Aucun accès Prisma, R2 ou secret serveur n'y
//! entre, et aucune commande ne rend un jeton.

pub mod api_admin;
pub mod authentification;
pub mod commandes;
pub mod configuration;
pub mod erreur;
pub mod securite;
pub mod stockage_secret;
pub mod transport;

use std::sync::Arc;

use tauri::Manager;

use crate::api_admin::PasserelleApi;
use crate::authentification::Authentificateur;
use crate::authentification::{fabrique_trousseau, FabriqueStockage};
use crate::commandes::EtatApplication;
use crate::configuration::Configuration;
use crate::stockage_secret::{StockageSecret, StockageTrousseau};
use crate::transport::TransportReqwest;

/// Service sous lequel le trousseau du système enregistre les refresh tokens.
/// Chaque identité a son entrée (`session:<id>`), pour qu'une connexion avec un
/// palier inférieur ne puisse pas hériter du palier supérieur.
const SERVICE_TROUSSEAU: &str = "cm.structura.admin";

/// Compte fixe qui retient l'identifiant de la dernière session persistée.
/// Ce pointeur n'est pas un secret : c'est un UUID, sans lequel le démarrage
/// ne saurait pas quelle entrée du trousseau relire.
const COMPTE_TRACE: &str = "derniere-session";

/// Assemble l'état applicatif. Séparé du démarrage Tauri pour rester
/// testable et lisible.
fn construire_etat(
    configuration: Configuration,
    transport: Arc<TransportReqwest>,
    fabrique: FabriqueStockage,
    trace: Arc<dyn StockageSecret>,
) -> (Arc<Authentificateur>, Arc<PasserelleApi>) {
    let authentification = Arc::new(Authentificateur::nouveau(
        configuration.clone(),
        transport.clone(),
        fabrique,
        trace,
    ));
    let passerelle = Arc::new(PasserelleApi::nouveau(
        configuration,
        transport,
        authentification.clone(),
    ));
    (authentification, passerelle)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let configuration = match Configuration::depuis_environnement() {
        Ok(configuration) => Arc::new(configuration),
        Err(erreur) => {
            // Sans URL d'API fiables, l'application ne peut rien faire de
            // sûr : elle s'arrête en nommant la variable fautive.
            eprintln!("Configuration invalide : {erreur}");
            std::process::exit(1);
        }
    };

    let transport = match TransportReqwest::nouveau() {
        Ok(transport) => Arc::new(transport),
        Err(_) => {
            eprintln!("Le client HTTP n'a pas pu être initialisé.");
            std::process::exit(1);
        }
    };

    let fabrique = fabrique_trousseau(SERVICE_TROUSSEAU);
    let trace: Arc<dyn StockageSecret> =
        Arc::new(StockageTrousseau::nouveau(SERVICE_TROUSSEAU, COMPTE_TRACE));
    let (authentification, passerelle) =
        construire_etat((*configuration).clone(), transport, fabrique, trace);

    let configuration_fenetre = Arc::clone(&configuration);

    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(
            |app, _arguments, _dossier| {
                if let Some(fenetre) = app.get_webview_window(securite::FENETRE_PRINCIPALE) {
                    let _ = fenetre.set_focus();
                }
            },
        ))
        .plugin(
            tauri_plugin_log::Builder::default()
                .level(if configuration.mode_dev() {
                    log::LevelFilter::Debug
                } else {
                    log::LevelFilter::Warn
                })
                .build(),
        )
        .manage(EtatApplication {
            authentification,
            passerelle,
            version: env!("CARGO_PKG_VERSION"),
        })
        .setup(move |app| {
            securite::construire_fenetre(app, &configuration_fenetre)?;
            Ok(())
        })
        .invoke_handler(commandes::gestionnaire())
        .run(tauri::generate_context!())
        .expect("échec du démarrage de l'application");
}

#[cfg(test)]
mod tests_support;

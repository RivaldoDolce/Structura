//! Durcissement du WebView.
//!
//! Le shell Tauri n'est pas une frontière de confiance : l'API reste seule
//! juge des droits. Il l'est en revanche pour le contenu affiché — un lien
//! public ne doit jamais s'exécuter avec l'origine interne, et l'ouverture
//! d'une nouvelle fenêtre est refusée sans exception.

use std::sync::Arc;

use tauri::webview::{NewWindowFeatures, NewWindowResponse};
use tauri::{App, Url, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Wry};

use crate::configuration::{navigation_autorisee, Configuration};

/// Libellé de l'unique fenêtre de l'application.
pub const FENETRE_PRINCIPALE: &str = "principale";

/// Page chargée à la construction. Aucun état de session n'y est injecté :
/// la connexion se fait dans l'application, sur un formulaire contrôlé.
const PAGE_ACCUEIL: &str = "index.html";

/// Construit la fenêtre principale, seule autorisée à exécuter du code.
pub fn construire_fenetre(
    app: &App,
    configuration: &Arc<Configuration>,
) -> tauri::Result<WebviewWindow> {
    let mode_dev = configuration.mode_dev();

    WebviewWindowBuilder::new(
        app,
        FENETRE_PRINCIPALE,
        WebviewUrl::App(PAGE_ACCUEIL.into()),
    )
    .title("Structura — Administration")
    .inner_size(1440.0, 900.0)
    .min_inner_size(1024.0, 700.0)
    .center()
    .resizable(true)
    .devtools(mode_dev)
    .incognito(true)
    .zoom_hotkeys_enabled(false)
    .on_navigation(move |url: &Url| navigation_autorisee(url, mode_dev))
    .on_new_window(refuser_fenetre)
    .build()
}

/// Toute demande de fenêtre supplémentaire est refusée : un lien externe
/// s'ouvre dans le navigateur du système sur décision explicite de l'humain,
/// jamais par un clic oublié dans un WebView privilégié.
fn refuser_fenetre(_url: Url, _features: NewWindowFeatures) -> NewWindowResponse<Wry> {
    NewWindowResponse::Deny
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Le libellé de la fenêtre est référencé par la capabilité Tauri :
    /// le renommer sans mettre à jour `capabilities/default.json` rendrait
    /// toutes les commandes inaccessibles.
    #[test]
    fn le_libelle_de_fenetre_correspond_a_la_capabilite() {
        let brut = include_str!("../capabilities/default.json");
        let capacite: serde_json::Value = serde_json::from_str(brut).expect("capabilité");
        let fenetres = capacite["windows"].as_array().expect("fenêtres");
        assert_eq!(fenetres.len(), 1);
        assert_eq!(fenetres[0].as_str(), Some(FENETRE_PRINCIPALE));
    }

    #[test]
    fn la_page_initiale_reste_servie_localement() {
        assert_eq!(PAGE_ACCUEIL, "index.html");
    }
}

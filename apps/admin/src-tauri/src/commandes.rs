//! Surface IPC de l'application.
//!
//! Huit commandes seulement, toutes en lecture ou en authentification : rien
//! qui expose un jeton, une URL arbitraire ou un fichier local. Chaque
//! commande délègue au module responsable ; aucune ne connaît d'état propre.

use serde::Serialize;
use tauri::State;

use crate::api_admin::{DemandeApi, PasserelleApi, ReponseApi};
use crate::authentification::{EtatConnexion, Identifiants, ResultatConnexion, StatutAuth};
use crate::erreur::ErreurCommande;

/// État partagé injecté par `lib.rs`.
pub struct EtatApplication {
    pub authentification: std::sync::Arc<crate::authentification::Authentificateur>,
    pub passerelle: std::sync::Arc<PasserelleApi>,
    pub version: &'static str,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InfoApplication {
    pub version: String,
    pub plateforme: String,
}

#[tauri::command]
pub async fn auth_login(
    identifiants: Identifiants,
    etat: State<'_, EtatApplication>,
) -> Result<ResultatConnexion, ErreurCommande> {
    etat.authentification.connecter(identifiants).await
}

#[tauri::command]
pub async fn auth_verifier_mfa(
    code: String,
    etat: State<'_, EtatApplication>,
) -> Result<ResultatConnexion, ErreurCommande> {
    etat.authentification.verifier_mfa(&code).await
}

/// Abandon explicite de la seconde étape : le challenge est détruit et
/// l'opérateur revient au formulaire de connexion.
#[tauri::command]
pub async fn auth_annuler_mfa(etat: State<'_, EtatApplication>) -> Result<(), ErreurCommande> {
    etat.authentification.abandonner_mfa().await;
    Ok(())
}

#[tauri::command]
pub async fn auth_bootstrap(
    etat: State<'_, EtatApplication>,
) -> Result<StatutAuth, ErreurCommande> {
    etat.authentification.bootstrap().await
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StatutCommande {
    pub etat: EtatConnexion,
}

#[tauri::command]
pub async fn auth_statut(
    etat: State<'_, EtatApplication>,
) -> Result<StatutCommande, ErreurCommande> {
    Ok(StatutCommande {
        etat: etat.authentification.etat().await?,
    })
}

#[tauri::command]
pub async fn auth_deconnexion(etat: State<'_, EtatApplication>) -> Result<(), ErreurCommande> {
    etat.authentification.deconnecter().await
}

#[tauri::command]
pub async fn admin_executer(
    demande: DemandeApi,
    etat: State<'_, EtatApplication>,
) -> Result<ReponseApi, ErreurCommande> {
    etat.passerelle.executer(demande).await
}

#[tauri::command]
pub fn info_application(etat: State<'_, EtatApplication>) -> InfoApplication {
    InfoApplication {
        version: etat.version.to_owned(),
        plateforme: std::env::consts::OS.to_owned(),
    }
}

/// Gestionnaire d'invocation : la liste des commandes accessibles au WebView.
pub fn gestionnaire() -> impl Fn(tauri::ipc::Invoke<tauri::Wry>) -> bool + Send + Sync + 'static {
    tauri::generate_handler![
        auth_login,
        auth_verifier_mfa,
        auth_annuler_mfa,
        auth_bootstrap,
        auth_statut,
        auth_deconnexion,
        admin_executer,
        info_application,
    ]
}

//! Script de compilation.
//!
//! Deux responsabilités : exposer les valeurs publiques du client à la
//! compilation, et déclarer à Tauri la liste exacte des commandes IPC pour que
//! l'ACL générée reste alignée sur le code.

const COMMANDES: &[&str] = &[
    "auth_login",
    "auth_verifier_mfa",
    "auth_annuler_mfa",
    "auth_bootstrap",
    "auth_statut",
    "auth_deconnexion",
    "admin_executer",
    "info_application",
];

/// Charge les valeurs publiques depuis `apps/admin/.env`.
///
/// Seules les clés préfixées `STRUCTURA_` sont exposées : l'URL de l'API, l'URL
/// Supabase et la clé publiable. Aucun secret serveur n'a de raison d'être
/// compilé dans un binaire distribué. Une variable déjà présente dans
/// l'environnement garde la priorité, ce qui permet à la CI d'injecter une
/// valeur sans écrire de fichier.
fn exposer_environment_public() {
    println!("cargo:rerun-if-changed=../.env");

    let Ok(valeurs) = dotenvy::from_path_iter("../.env") else {
        return;
    };

    for entree in valeurs.flatten() {
        let (cle, valeur) = entree;
        if !cle.starts_with("STRUCTURA_") || std::env::var_os(&cle).is_some() {
            continue;
        }
        println!("cargo:rustc-env={cle}={valeur}");
    }
}

fn main() {
    exposer_environment_public();

    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(COMMANDES)),
    )
    .expect("échec de la génération Tauri");
}

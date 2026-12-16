//! Configuration publique du client desktop.
//!
//! Les trois valeurs sont compilées dans le binaire : l'URL de l'API, l'URL
//! Supabase et la clé publiable. Aucune n'est un secret serveur. Toute valeur
//! ambiguë fait échouer le démarrage plutôt que de dégrader la sécurité : un
//! client qui accepterait silencieusement une origine HTTP en production
//! enverrait ses jetons en clair.

use url::Url;

/// Bornes de la clé publiable : en dessous, c'est une coquille ; au-delà,
/// c'est un secret qui a été collé par erreur.
const CLE_MIN: usize = 16;
const CLE_MAX: usize = 512;

#[derive(Clone)]
pub struct Configuration {
    api: Url,
    supabase: Url,
    cle_publiable: String,
    mode_dev: bool,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ErreurConfiguration(pub String);

impl std::fmt::Display for ErreurConfiguration {
    fn fmt(&self, formateur: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formateur.write_str(&self.0)
    }
}

impl std::error::Error for ErreurConfiguration {}

impl std::fmt::Debug for Configuration {
    fn fmt(&self, formateur: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        formateur
            .debug_struct("Configuration")
            .field("api", &self.api.as_str())
            .field("supabase", &self.supabase.as_str())
            .field("cle_publiable", &"[masquée]")
            .field("mode_dev", &self.mode_dev)
            .finish()
    }
}

/// Lit une origine : racine seule, sans identifiants, chemin, requête ni
/// fragment. HTTP n'est toléré qu'en développement et sur la boucle locale.
fn lire_origine(valeur: &str, nom: &str, mode_dev: bool) -> Result<Url, ErreurConfiguration> {
    let url = Url::parse(valeur.trim())
        .map_err(|_| ErreurConfiguration(format!("{nom} est une URL invalide.")))?;

    if !url.username().is_empty() || url.password().is_some() {
        return Err(ErreurConfiguration(format!(
            "{nom} ne doit pas contenir d'identifiants."
        )));
    }

    let hote_local = matches!(
        url.host_str()
            .map(|hote| hote.to_ascii_lowercase())
            .as_deref(),
        Some("localhost") | Some("127.0.0.1") | Some("[::1]")
    );

    match url.scheme() {
        "https" => {}
        "http" if mode_dev && hote_local => {}
        _ => {
            return Err(ErreurConfiguration(format!("{nom} doit utiliser HTTPS.")));
        }
    }

    if url.path() != "/" || url.query().is_some() || url.fragment().is_some() {
        return Err(ErreurConfiguration(format!(
            "{nom} doit désigner une origine, sans chemin, requête ni fragment."
        )));
    }

    Ok(url)
}

impl Configuration {
    /// Lit les valeurs compilées par `build.rs` depuis `apps/admin/.env`.
    pub fn depuis_environnement() -> Result<Self, ErreurConfiguration> {
        Self::nouvelle(
            option_env!("STRUCTURA_API_URL").unwrap_or_default(),
            option_env!("STRUCTURA_SUPABASE_URL").unwrap_or_default(),
            option_env!("STRUCTURA_SUPABASE_PUBLISHABLE_KEY").unwrap_or_default(),
            cfg!(debug_assertions),
        )
    }

    pub fn nouvelle(
        api: &str,
        supabase: &str,
        cle_publiable: &str,
        mode_dev: bool,
    ) -> Result<Self, ErreurConfiguration> {
        let api = lire_origine(api, "STRUCTURA_API_URL", mode_dev)?;
        let supabase = lire_origine(supabase, "STRUCTURA_SUPABASE_URL", mode_dev)?;

        let cle_publiable = cle_publiable.trim();
        if cle_publiable.len() < CLE_MIN || cle_publiable.len() > CLE_MAX {
            return Err(ErreurConfiguration(
                "STRUCTURA_SUPABASE_PUBLISHABLE_KEY est absente ou mal formée.".to_owned(),
            ));
        }
        if !cle_publiable
            .chars()
            .all(|caractere| caractere.is_ascii_alphanumeric() || "_-.".contains(caractere))
        {
            return Err(ErreurConfiguration(
                "STRUCTURA_SUPABASE_PUBLISHABLE_KEY contient des caractères interdits.".to_owned(),
            ));
        }

        Ok(Self {
            api,
            supabase,
            cle_publiable: cle_publiable.to_owned(),
            mode_dev,
        })
    }

    pub fn api(&self) -> &Url {
        &self.api
    }

    pub fn supabase(&self) -> &Url {
        &self.supabase
    }

    pub fn cle_publiable(&self) -> &str {
        &self.cle_publiable
    }

    pub fn mode_dev(&self) -> bool {
        self.mode_dev
    }

    /// Origine de l'API sous la forme `schema://hote[:port]`.
    pub fn origine_api(&self) -> String {
        self.api.origin().ascii_serialization()
    }
}

/// Autorise une navigation dans le WebView principal.
///
/// Le contenu est servi par `tauri://localhost` (macOS, Linux) ou
/// `https://tauri.localhost` (Windows, Android). Le serveur Vite n'est accepté
/// qu'en compilation de développement, sur la boucle locale.
pub fn navigation_autorisee(url: &Url, mode_dev: bool) -> bool {
    let hote = url.host_str().map(str::to_ascii_lowercase);

    match (url.scheme(), hote.as_deref()) {
        ("tauri", Some("localhost")) | ("https", Some("tauri.localhost")) => true,
        ("http", Some("localhost") | Some("127.0.0.1")) if mode_dev => true,
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn config(
        api: &str,
        supabase: &str,
        mode_dev: bool,
    ) -> Result<Configuration, ErreurConfiguration> {
        Configuration::nouvelle(api, supabase, "sb_publishable_0123456789abcdef", mode_dev)
    }

    #[test]
    fn accepte_deux_origines_https_et_normalise_l_origine_api() {
        let valeur = config(
            "https://admin.example.test/",
            "https://projet.supabase.co/",
            false,
        )
        .expect("configuration valide");
        assert_eq!(valeur.api().as_str(), "https://admin.example.test/");
        assert_eq!(valeur.supabase().as_str(), "https://projet.supabase.co/");
        assert_eq!(valeur.origine_api(), "https://admin.example.test");
    }

    #[test]
    fn refuse_http_hors_developpement_local() {
        assert!(config(
            "http://admin.example.test",
            "https://projet.supabase.co",
            false
        )
        .is_err());
        assert!(config("http://127.0.0.1:3000", "https://projet.supabase.co", false).is_err());
        assert!(config("http://127.0.0.1:3000", "http://127.0.0.1:54321", true).is_ok());
        assert!(config("http://localhost:3000", "http://localhost:54321", true).is_ok());
        assert!(config("http://10.0.0.2:3000", "http://127.0.0.1:54321", true).is_err());
    }

    #[test]
    fn refuse_identifiants_chemin_requete_schema_et_fragment() {
        for api in [
            "https://user:pass@admin.example.test",
            "https://admin.example.test/api",
            "https://admin.example.test/?x=1",
            "https://admin.example.test/#fragment",
            "ftp://admin.example.test",
            "pas une url",
        ] {
            assert!(
                config(api, "https://projet.supabase.co", false).is_err(),
                "{api}"
            );
        }
    }

    #[test]
    fn borne_et_valide_la_cle_publiable() {
        let api = "https://admin.example.test";
        let supabase = "https://projet.supabase.co";
        assert!(Configuration::nouvelle(api, supabase, "trop-courte", false).is_err());
        assert!(
            Configuration::nouvelle(api, supabase, "sb_publishable_0123456789 abcdef", false)
                .is_err()
        );
        assert!(Configuration::nouvelle(api, supabase, &"a".repeat(CLE_MAX + 1), false).is_err());
        assert!(Configuration::nouvelle(api, supabase, "   ", false).is_err());
    }

    #[test]
    fn ne_montre_jamais_la_cle_dans_le_debug() {
        let valeur = config(
            "https://admin.example.test",
            "https://projet.supabase.co",
            false,
        )
        .expect("configuration valide");
        let texte = format!("{valeur:?}");
        assert!(!texte.contains("sb_publishable"));
        assert!(texte.contains("[masquée]"));
    }

    #[test]
    fn autorise_uniquement_les_origines_internes_et_le_serveur_de_developpement() {
        let interne = Url::parse("tauri://localhost/index.html").expect("URL");
        let windows = Url::parse("https://tauri.localhost/index.html").expect("URL");
        let dev = Url::parse("http://localhost:5173/admin").expect("URL");
        let distant = Url::parse("https://exemple.test/").expect("URL");
        assert!(navigation_autorisee(&interne, false));
        assert!(navigation_autorisee(&windows, false));
        assert!(!navigation_autorisee(&dev, false));
        assert!(navigation_autorisee(&dev, true));
        assert!(!navigation_autorisee(&distant, true));
        assert!(!navigation_autorisee(
            &Url::parse("javascript:alert(1)").expect("URL"),
            true
        ));
        assert!(!navigation_autorisee(
            &Url::parse("file:///etc/passwd").expect("URL"),
            false
        ));
    }
}

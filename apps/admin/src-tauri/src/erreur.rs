//! Erreurs stables de la frontière IPC.
//!
//! Le WebView ne reçoit jamais un message de bibliothèque, une URL amont ou
//! un corps de réponse : uniquement un code et une phrase choisis ici.

use serde::Serialize;

use crate::transport::ErreurTransport;

/// Codes exposés au pont TypeScript. Toute nouvelle commande doit réutiliser
/// un code existant ou en ajouter un testé.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CodeErreur {
    RequeteInvalide,
    AuthentificationEchouee,
    MfaRequise,
    MfaEchouee,
    MfaTropDeTentatives,
    SessionExpiree,
    ReseauIndisponible,
    DelaiDepasse,
    ReponseInvalide,
    ReponseTropVolumineuse,
    StockageIndisponible,
    ServiceIndisponible,
    TropDeTentatives,
    ConfigurationInvalide,
    OperationRefusee,
}

impl CodeErreur {
    pub const fn texte(self) -> &'static str {
        match self {
            Self::RequeteInvalide => "REQUETE_INVALIDE",
            Self::AuthentificationEchouee => "AUTHENTIFICATION_ECHOUEE",
            Self::MfaRequise => "MFA_REQUISE",
            Self::MfaEchouee => "MFA_ECHOUEE",
            Self::MfaTropDeTentatives => "MFA_TROP_DE_TENTATIVES",
            Self::SessionExpiree => "SESSION_EXPIREE",
            Self::ReseauIndisponible => "RESEAU_INDISPONIBLE",
            Self::DelaiDepasse => "DELAI_DEPASSE",
            Self::ReponseInvalide => "REPONSE_INVALIDE",
            Self::ReponseTropVolumineuse => "REPONSE_TROP_VOLUMINEUSE",
            Self::StockageIndisponible => "STOCKAGE_INDISPONIBLE",
            Self::ServiceIndisponible => "SERVICE_INDISPONIBLE",
            Self::TropDeTentatives => "TROP_DE_TENTATIVES",
            Self::ConfigurationInvalide => "CONFIGURATION_INVALIDE",
            Self::OperationRefusee => "OPERATION_REFUSEE",
        }
    }
}

/// Charge utile d'erreur sérialisée par Tauri.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ErreurCommande {
    pub code: &'static str,
    pub message: String,
}

impl ErreurCommande {
    pub fn nouvelle(code: CodeErreur, message: impl Into<String>) -> Self {
        Self {
            code: code.texte(),
            message: message.into(),
        }
    }

    pub fn requete(message: impl Into<String>) -> Self {
        Self::nouvelle(CodeErreur::RequeteInvalide, message)
    }

    pub fn session_expiree() -> Self {
        Self::nouvelle(
            CodeErreur::SessionExpiree,
            "Votre session a expiré. Reconnectez-vous.",
        )
    }

    pub fn reponse_invalide() -> Self {
        Self::nouvelle(CodeErreur::ReponseInvalide, "Réponse du serveur invalide.")
    }

    /// Traduit une panne de transport sans jamais en reprendre le détail.
    pub fn depuis_transport(erreur: ErreurTransport) -> Self {
        match erreur {
            ErreurTransport::Reseau => Self::nouvelle(
                CodeErreur::ReseauIndisponible,
                "Le réseau est indisponible. Vérifiez votre connexion.",
            ),
            ErreurTransport::Delai => Self::nouvelle(
                CodeErreur::DelaiDepasse,
                "Le serveur met trop de temps à répondre.",
            ),
            ErreurTransport::TropVolumineuse => Self::nouvelle(
                CodeErreur::ReponseTropVolumineuse,
                "La réponse du serveur dépasse la taille autorisée.",
            ),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serialise_un_code_stable_et_un_message() {
        let valeur = serde_json::to_value(ErreurCommande::requete("Chemin interdit."))
            .expect("sérialisation");
        assert_eq!(valeur["code"], "REQUETE_INVALIDE");
        assert_eq!(valeur["message"], "Chemin interdit.");
    }

    #[test]
    fn traduit_les_pannes_de_transport_en_codes_distincts() {
        assert_eq!(
            ErreurCommande::depuis_transport(ErreurTransport::Reseau).code,
            "RESEAU_INDISPONIBLE"
        );
        assert_eq!(
            ErreurCommande::depuis_transport(ErreurTransport::Delai).code,
            "DELAI_DEPASSE"
        );
        assert_eq!(
            ErreurCommande::depuis_transport(ErreurTransport::TropVolumineuse).code,
            "REPONSE_TROP_VOLUMINEUSE"
        );
    }
}

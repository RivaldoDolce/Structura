//! Conservation du jeton de rafraîchissement.
//!
//! Le trousseau du système est la seule implémentation de production. Un
//! échec de lecture ou d'écriture est remonté, jamais remplacé par un fichier
//! en clair.

use std::sync::Mutex;

const LONGUEUR_MAX: usize = 4096;

#[derive(Debug, thiserror::Error)]
#[error("stockage sécurisé indisponible")]
pub struct ErreurStockage;

pub trait StockageSecret: Send + Sync {
    fn lire(&self) -> Result<Option<String>, ErreurStockage>;
    fn ecrire(&self, valeur: &str) -> Result<(), ErreurStockage>;
    fn effacer(&self) -> Result<(), ErreurStockage>;
}

/// Trousseau natif : macOS Keychain, Windows Credential Manager, Secret
/// Service ou keyutils selon la plateforme Linux.
///
/// Le compte indexe **l'identité**, jamais la session. Toute session obtenue
/// par un autre compte commence par effacer l'entrée de l'occupant précédent :
/// reconnecter avec un palier inférieur supprime donc les jetons que le palier
/// élevé laissait dans le trousseau, sans quoi un mot de passe d'agent de
/// liaison resterait lié à la session du propriétaire.
pub struct StockageTrousseau {
    service: String,
    compte: String,
}

impl StockageTrousseau {
    pub fn nouveau(service: impl Into<String>, compte: impl Into<String>) -> Self {
        Self {
            service: service.into(),
            compte: compte.into(),
        }
    }

    /// Construit le stockage d'une session : l'identité vient de Supabase, pas
    /// du WebView. Un utilisateur inconnu est refusé (échec fermé).
    pub fn pour_utilisateur(
        service: impl Into<String>,
        utilisateur_id: &str,
    ) -> Result<Self, ErreurStockage> {
        let compte = identifiant_opaque(utilisateur_id).ok_or(ErreurStockage)?;
        Ok(Self {
            service: service.into(),
            compte,
        })
    }

    fn entree(&self) -> Result<keyring::Entry, ErreurStockage> {
        keyring::Entry::new(&self.service, &self.compte).map_err(|_| ErreurStockage)
    }
}

/// Identifiant opaque et borné : UUID Supabase, identifiant de facteur TOTP.
/// Tout le reste — espaces, deux-points, barres, accents — est rejeté.
pub fn identifiant_opaque(valeur: &str) -> Option<String> {
    let valide = !valeur.is_empty()
        && valeur.len() <= 64
        && valeur
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
    valide.then(|| format!("session:{valeur}"))
}

fn valider(valeur: &str) -> Result<(), ErreurStockage> {
    if valeur.is_empty() || valeur.len() > LONGUEUR_MAX || valeur.chars().any(char::is_control) {
        return Err(ErreurStockage);
    }
    Ok(())
}

impl StockageSecret for StockageTrousseau {
    fn lire(&self) -> Result<Option<String>, ErreurStockage> {
        match self.entree()?.get_password() {
            Ok(valeur) => {
                valider(&valeur)?;
                Ok(Some(valeur))
            }
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(_) => Err(ErreurStockage),
        }
    }

    fn ecrire(&self, valeur: &str) -> Result<(), ErreurStockage> {
        valider(valeur)?;
        self.entree()?
            .set_password(valeur)
            .map_err(|_| ErreurStockage)
    }

    fn effacer(&self) -> Result<(), ErreurStockage> {
        match self.entree()?.delete_password() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(_) => Err(ErreurStockage),
        }
    }
}

#[derive(Default)]
pub struct StockageMemoire {
    valeur: Mutex<Option<String>>,
}

impl StockageSecret for StockageMemoire {
    fn lire(&self) -> Result<Option<String>, ErreurStockage> {
        let garde = self.valeur.lock().map_err(|_| ErreurStockage)?;
        Ok(garde.clone())
    }

    fn ecrire(&self, valeur: &str) -> Result<(), ErreurStockage> {
        valider(valeur)?;
        let mut garde = self.valeur.lock().map_err(|_| ErreurStockage)?;
        *garde = Some(valeur.to_owned());
        Ok(())
    }

    fn effacer(&self) -> Result<(), ErreurStockage> {
        let mut garde = self.valeur.lock().map_err(|_| ErreurStockage)?;
        *garde = None;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn aller_retour_et_effacement_idempotent() {
        let stockage = StockageMemoire::default();
        assert_eq!(stockage.lire().expect("lecture"), None);
        stockage
            .ecrire("jeton-de-rafraichissement")
            .expect("écriture");
        assert_eq!(
            stockage.lire().expect("lecture"),
            Some("jeton-de-rafraichissement".to_owned())
        );
        stockage.effacer().expect("effacement");
        stockage.effacer().expect("effacement idempotent");
        assert_eq!(stockage.lire().expect("lecture"), None);
    }

    #[test]
    fn indexe_le_trousseau_par_identite_et_refuse_une_identite_ambigue() {
        let stockage = StockageTrousseau::pour_utilisateur(
            "cm.structura.admin",
            "5f0c1c62-0000-4000-8000-000000000000",
        )
        .expect("identité valide");
        assert_eq!(
            stockage.compte,
            "session:5f0c1c62-0000-4000-8000-000000000000"
        );

        for identite in ["", "a:b", "../x", &"a".repeat(65), "é"] {
            assert!(
                StockageTrousseau::pour_utilisateur("cm.structura.admin", identite).is_err(),
                "{identite}"
            );
        }
    }

    #[test]
    fn refuse_une_valeur_vide_ou_colossale() {
        let stockage = StockageMemoire::default();
        assert!(stockage.ecrire("").is_err());
        assert!(stockage.ecrire(&"a".repeat(LONGUEUR_MAX + 1)).is_err());
        assert_eq!(stockage.lire().expect("lecture"), None);
    }
}

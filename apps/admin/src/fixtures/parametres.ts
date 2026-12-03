import type { ParametresPlateforme } from "@/schemas/parametres";

/**
 * Réglages de démonstration.
 *
 * Ils racontent une plateforme en production : contact public, promesse de
 * réponse à 24 h, alerte paiement à 1 h, aucune maintenance en cours.
 */
export const PARAMETRES_DEMO: ParametresPlateforme = {
  identite: {
    nomCommercial: "Structura",
    emailContact: "contact@structura.cm",
    telephoneContact: "+237699123456",
    adresse: "Rue Njo-Njo, Bonapriso",
    ville: "Douala",
    pays: "Cameroun",
  },
  exploitation: {
    delaiReponseHeures: 24,
    seuilAlertePaiementHeures: 1,
    maintenance: false,
    messageMaintenance: null,
  },
  notifications: {
    nouveauLead: true,
    paiementEnAttente: true,
    budgetChantier: true,
    emailCopie: "direction@structura.cm",
  },
  // Même instant et même auteure que l'écriture SETTING_CHANGE du journal :
  // la démonstration ne raconte pas deux histoires différentes.
  misAJourLe: "2026-11-28T01:45:00.000Z",
  modifiePar: "Samuel Talla",
};

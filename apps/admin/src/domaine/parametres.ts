/**
 * Règles pures des paramètres de la plateforme.
 *
 * Les bornes et les comparaisons vivent ici pour que le formulaire, le
 * magasin et les tests parlent des mêmes limites. Aucun montant financier
 * n'entre dans cet objet : les prix restent dans les modules qui les calculent.
 */

import type { ParametresPlateforme, SaisieParametres } from "@/schemas/parametres";

export const LONGUEUR_NOM_COMMERCIAL_MAX = 80;
export const LONGUEUR_ADRESSE_MAX = 160;
export const LONGUEUR_VILLE_MAX = 60;
export const LONGUEUR_MESSAGE_MAINTENANCE_MAX = 280;
export const DUREE_REPONSE_MIN = 1;
export const DUREE_REPONSE_MAX = 72;
export const SEUIL_PAIEMENT_MIN = 1;
export const SEUIL_PAIEMENT_MAX = 72;

/** Le mode maintenance n'a de sens que si le message public est fourni. */
export function estMaintenanceActive(
  parametres: Pick<ParametresPlateforme, "exploitation">
): boolean {
  return parametres.exploitation.maintenance;
}

/** Phrase de synthèse du cartouche, sans jargon d'exploitation. */
export function resumeParametres(
  parametres: Pick<ParametresPlateforme, "exploitation">
): string {
  return parametres.exploitation.maintenance
    ? "Maintenance active"
    : `Réponse promise sous ${parametres.exploitation.delaiReponseHeures} h`;
}

/**
 * Deux saisies portent-elles le même contenu ?
 *
 * L'horodatage et l'auteur sont volontairement ignorés : enregistrer deux
 * fois le même formulaire ne doit ni changer la date ni créer une ligne
 * d'audit qui laisserait croire à une modification.
 */
export function parametresEquivalents(
  gauche: SaisieParametres,
  droite: SaisieParametres
): boolean {
  return signature(gauche) === signature(droite);
}

function signature(parametres: SaisieParametres): string {
  return JSON.stringify({
    identite: [
      parametres.identite.nomCommercial,
      parametres.identite.emailContact,
      parametres.identite.telephoneContact,
      parametres.identite.adresse,
      parametres.identite.ville,
      parametres.identite.pays,
    ],
    exploitation: [
      parametres.exploitation.delaiReponseHeures,
      parametres.exploitation.seuilAlertePaiementHeures,
      parametres.exploitation.maintenance,
      parametres.exploitation.messageMaintenance,
    ],
    notifications: [
      parametres.notifications.nouveauLead,
      parametres.notifications.paiementEnAttente,
      parametres.notifications.budgetChantier,
      parametres.notifications.emailCopie,
    ],
  });
}

/**
 * Différence champ par champ entre deux saisies, pour le journal d'audit.
 *
 * Les clés sont aplaties (`identite.ville`) : le journal reste lisible et
 * ne recopie que ce qui a changé, jamais l'objet complet avec ses données
 * de contact.
 */
export interface DifferencesParametres {
  ancien: Record<string, unknown>;
  nouveau: Record<string, unknown>;
}

export function differencesParametres(
  avant: SaisieParametres,
  apres: SaisieParametres
): DifferencesParametres | null {
  const ancien: Record<string, unknown> = {};
  const nouveau: Record<string, unknown> = {};

  for (const [cle, lire] of CHAMPS_AUDITES) {
    const valeurAvant = lire(avant);
    const valeurApres = lire(apres);
    if (valeurAvant !== valeurApres) {
      ancien[cle] = valeurAvant;
      nouveau[cle] = valeurApres;
    }
  }

  return Object.keys(ancien).length === 0 ? null : { ancien, nouveau };
}

const CHAMPS_AUDITES: ReadonlyArray<
  [string, (parametres: SaisieParametres) => unknown]
> = [
  ["identite.nomCommercial", (p) => p.identite.nomCommercial],
  ["identite.emailContact", (p) => p.identite.emailContact],
  ["identite.telephoneContact", (p) => p.identite.telephoneContact],
  ["identite.adresse", (p) => p.identite.adresse],
  ["identite.ville", (p) => p.identite.ville],
  ["identite.pays", (p) => p.identite.pays],
  ["exploitation.delaiReponseHeures", (p) => p.exploitation.delaiReponseHeures],
  [
    "exploitation.seuilAlertePaiementHeures",
    (p) => p.exploitation.seuilAlertePaiementHeures,
  ],
  ["exploitation.maintenance", (p) => p.exploitation.maintenance],
  ["exploitation.messageMaintenance", (p) => p.exploitation.messageMaintenance],
  ["notifications.nouveauLead", (p) => p.notifications.nouveauLead],
  ["notifications.paiementEnAttente", (p) => p.notifications.paiementEnAttente],
  ["notifications.budgetChantier", (p) => p.notifications.budgetChantier],
  ["notifications.emailCopie", (p) => p.notifications.emailCopie],
];

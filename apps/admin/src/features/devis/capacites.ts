import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

/**
 * Capacités du module Devis.
 *
 * Le cycle de vie — qualifier, démarrer, accepter, refuser — suit
 * `devis.publish` : ce sont des décisions commerciales, pas de la simple
 * correction de fiche. Le chef de projet peut consulter les devis mais pas les
 * faire avancer ; l'administration garde la main sur l'engagement.
 */
export interface CapacitesDevis {
  lire: boolean;
  creer: boolean;
  modifier: boolean;
  gererStatut: boolean;
  lireMedias: boolean;
  lireLeads: boolean;
}

export function capacitesDevis(role: RoleKey): CapacitesDevis {
  return {
    lire: peut(role, "devis.read"),
    creer: peut(role, "devis.create"),
    modifier: peut(role, "devis.update"),
    gererStatut: peut(role, "devis.publish"),
    lireMedias: peut(role, "media.read"),
    lireLeads: peut(role, "leads.read"),
  };
}

/** Vrai dès qu'un geste autre que la lecture est possible. */
export function auMoinsUneAction(capacites: CapacitesDevis): boolean {
  return capacites.creer || capacites.modifier || capacites.gererStatut;
}

/**
 * Vrai si une ligne peut porter au moins une action.
 *
 * La création n'est pas une action de ligne : une colonne « Actions » vide
 * parce que le rôle peut seulement créer serait un contresens visuel.
 */
export function actionsLignePossibles(capacites: CapacitesDevis): boolean {
  return capacites.gererStatut;
}

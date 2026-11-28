import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

/**
 * Capacités du module Chantiers.
 *
 * Le chef de projet agit sur le chantier et ses tâches ; l’administration
 * ajoute la finance. Lire un dossier ne donne pas le droit de voir ses
 * dépenses : `chantiers.finance` reste un droit séparé.
 */
export interface CapacitesChantiers {
  lire: boolean;
  modifierChantier: boolean;
  lireTaches: boolean;
  creerTache: boolean;
  modifierTache: boolean;
  voirFinance: boolean;
}

export function capacitesChantiers(role: RoleKey): CapacitesChantiers {
  return {
    lire: peut(role, "chantiers.read"),
    modifierChantier: peut(role, "chantiers.update"),
    lireTaches: peut(role, "taches.read"),
    creerTache: peut(role, "taches.create"),
    modifierTache: peut(role, "taches.update"),
    voirFinance: peut(role, "chantiers.finance"),
  };
}

/** Vrai si le rôle peut ouvrir le module. */
export function auMoinsUneLecture(capacites: CapacitesChantiers): boolean {
  return capacites.lire;
}

/** Vrai si une tâche peut porter une action de statut. */
export function actionsTachePossibles(capacites: CapacitesChantiers): boolean {
  return capacites.modifierTache;
}

import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

/**
 * Ce que le rôle courant a le droit de faire dans l'arbre des catégories.
 *
 * Décidé une fois, à un seul endroit : sans cela, le bouton de création,
 * chaque ligne du tableau et les liens de l'écran sections referaient le test
 * chacun pour soi. Rappel du cahier §28.2 : ceci est de l'affichage — la
 * vérification qui protège est celle du service, pas celle du navigateur.
 */
export interface CapacitesCategories {
  lire: boolean;
  creer: boolean;
  modifier: boolean;
  publier: boolean;
  deplacer: boolean;
  archiver: boolean;
}

export function capacitesCategories(role: RoleKey): CapacitesCategories {
  return {
    lire: peut(role, "categories.read"),
    creer: peut(role, "categories.create"),
    modifier: peut(role, "categories.update"),
    publier: peut(role, "categories.publish"),
    deplacer: peut(role, "categories.move"),
    // L'archivage est un retrait éditorial : il se range sous la mise à jour.
    archiver: peut(role, "categories.update"),
  };
}

/** Vrai si le rôle voit au moins une action sur l'écran. */
export function auMoinsUneAction(capacites: CapacitesCategories): boolean {
  return capacites.creer || capacites.publier || capacites.deplacer || capacites.archiver;
}
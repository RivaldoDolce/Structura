import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

/**
 * Ce que le rôle courant peut faire dans le catalogue des plans.
 *
 * Décidé une fois, à un seul endroit : la liste, le formulaire et chaque ligne
 * de table lisent ces capacités au lieu de refaire le test. Une divergence
 * afficherait un geste que le service refusera.
 *
 * L'archivage suit `plans.publish` : retirer un plan du catalogue est un geste
 * éditorial de la même famille que le dépublier, et le cahier §20 ne définit
 * pas de permission `plans.archive`. Le jour où elle existera, seule cette
 * fonction changera.
 *
 * Rappel du cahier §28.2 : ceci est de l'affichage. La vérification qui protège
 * est celle du service, pas celle du navigateur.
 */
export interface CapacitesPlans {
  /** Voir l'écran et lire la liste (plans.read). */
  lire: boolean;
  /** Ouvrir la création et enregistrer (plans.create). */
  creer: boolean;
  /** Ouvrir l'édition et enregistrer (plans.update). */
  modifier: boolean;
  /** Publier depuis la liste (plans.publish). */
  publier: boolean;
  /** Archiver un plan (plans.publish, faute de plans.archive). */
  archiver: boolean;
  /** Lire la médiathèque pour montrer et choisir les images et le PDF (media.read). */
  lireMedias: boolean;
}

export function capacitesPlans(role: RoleKey): CapacitesPlans {
  return {
    lire: peut(role, "plans.read"),
    creer: peut(role, "plans.create"),
    modifier: peut(role, "plans.update"),
    publier: peut(role, "plans.publish"),
    archiver: peut(role, "plans.publish"),
    lireMedias: peut(role, "media.read"),
  };
}

/** Vrai dès qu'un geste autre que la lecture est possible. */
export function auMoinsUneAction(capacites: CapacitesPlans): boolean {
  return capacites.creer || capacites.modifier || capacites.publier || capacites.archiver;
}

/**
 * Vrai si une ligne peut porter au moins une action.
 *
 * La création n'est pas une action de ligne : une colonne « Actions » vide
 * parce que le rôle peut seulement créer serait un contresens visuel. La table
 * utilise donc ce test, plus étroit que `auMoinsUneAction`.
 */
export function actionsLignePossibles(capacites: CapacitesPlans): boolean {
  return capacites.modifier || capacites.publier || capacites.archiver;
}

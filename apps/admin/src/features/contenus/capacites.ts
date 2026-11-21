import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

/**
 * Ce que le rôle courant a le droit de faire dans le moteur de contenus.
 *
 * Décidé une fois, à un seul endroit : sans cela, la barre d'actions et chaque
 * ligne de table referaient le test chacune pour soi, et une divergence
 * laisserait afficher un geste que le service refusera.
 *
 * Rappel du cahier §28.2 : ceci est de l'affichage. La vérification qui protège
 * est celle du service, pas celle du navigateur.
 */
export interface CapacitesContenus {
  /** Voir l'écran et lire la liste (content.read). */
  lire: boolean;
  /** Ouvrir la création et enregistrer (content.create). */
  creer: boolean;
  /** Ouvrir l'édition et enregistrer (content.update). */
  modifier: boolean;
  /** Publier depuis la liste (content.publish). */
  publier: boolean;
  /** Archiver un contenu (content.archive). */
  archiver: boolean;
}

export function capacitesContenus(role: RoleKey): CapacitesContenus {
  return {
    lire: peut(role, "content.read"),
    creer: peut(role, "content.create"),
    modifier: peut(role, "content.update"),
    publier: peut(role, "content.publish"),
    archiver: peut(role, "content.archive"),
  };
}

/** Vrai dès qu'un geste autre que la lecture est possible. */
export function auMoinsUneAction(capacites: CapacitesContenus): boolean {
  return capacites.creer || capacites.modifier || capacites.publier || capacites.archiver;
}

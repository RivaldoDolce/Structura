import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

/**
 * Ce que le rôle courant peut faire dans le portfolio.
 *
 * Décidé une fois, à un seul endroit : la liste, le formulaire et chaque ligne
 * de table lisent ces capacités au lieu de refaire le test. Une divergence
 * afficherait un geste que le service refusera.
 *
 * Rappel du cahier §28.2 : ceci est de l'affichage. La vérification qui protège
 * est celle du service, pas celle du navigateur.
 */
export interface CapacitesPortfolio {
  /** Voir l'écran et lire la liste (portfolio.read). */
  lire: boolean;
  /** Ouvrir la création et enregistrer (portfolio.create). */
  creer: boolean;
  /** Ouvrir l'édition et enregistrer (portfolio.update). */
  modifier: boolean;
  /** Publier depuis la liste (portfolio.publish). */
  publier: boolean;
  /** Archiver un projet (portfolio.archive). */
  archiver: boolean;
  /** Lire la médiathèque pour montrer et choisir les images (media.read). */
  lireMedias: boolean;
  /** Lire les contenus pour les associer (content.read). */
  lireContenus: boolean;
}

export function capacitesPortfolio(role: RoleKey): CapacitesPortfolio {
  return {
    lire: peut(role, "portfolio.read"),
    creer: peut(role, "portfolio.create"),
    modifier: peut(role, "portfolio.update"),
    publier: peut(role, "portfolio.publish"),
    archiver: peut(role, "portfolio.archive"),
    lireMedias: peut(role, "media.read"),
    lireContenus: peut(role, "content.read"),
  };
}

/** Vrai dès qu'un geste autre que la lecture est possible. */
export function auMoinsUneAction(capacites: CapacitesPortfolio): boolean {
  return capacites.creer || capacites.modifier || capacites.publier || capacites.archiver;
}

/**
 * Vrai si une ligne peut porter au moins une action.
 *
 * La création n'est pas une action de ligne : une colonne « Actions » vide
 * parce que le rôle peut seulement créer serait un contresens visuel. La table
 * utilise donc ce test, plus étroit que `auMoinsUneAction`.
 */
export function actionsLignePossibles(capacites: CapacitesPortfolio): boolean {
  return capacites.modifier || capacites.publier || capacites.archiver;
}

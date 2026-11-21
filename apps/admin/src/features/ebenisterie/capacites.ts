import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

/**
 * Ce que le rôle courant peut faire dans le catalogue d'ébénisterie.
 *
 * Décidé une fois, à un seul endroit : la liste, le formulaire et chaque ligne
 * de table lisent ces capacités au lieu de refaire le test. Une divergence
 * afficherait un geste que le service refusera.
 *
 * L'archivage suit `ebenisterie.publish` : retirer un produit du catalogue est
 * un geste éditorial de la même famille que le dépublier, et le cahier §21 ne
 * définit pas de permission `ebenisterie.archive`. Le jour où elle existera,
 * seule cette fonction changera.
 *
 * Rappel du cahier §28.2 : ceci est de l'affichage. La vérification qui protège
 * est celle du service, pas celle du navigateur.
 */
export interface CapacitesEbenisterie {
  /** Voir l'écran et lire la liste (ebenisterie.read). */
  lire: boolean;
  /** Ouvrir la création et enregistrer (ebenisterie.create). */
  creer: boolean;
  /** Ouvrir l'édition et enregistrer (ebenisterie.update). */
  modifier: boolean;
  /** Publier depuis la liste (ebenisterie.publish). */
  publier: boolean;
  /** Archiver un produit (ebenisterie.publish, faute de ebenisterie.archive). */
  archiver: boolean;
  /** Lire la médiathèque pour montrer et choisir les images (media.read). */
  lireMedias: boolean;
}

export function capacitesEbenisterie(role: RoleKey): CapacitesEbenisterie {
  return {
    lire: peut(role, "ebenisterie.read"),
    creer: peut(role, "ebenisterie.create"),
    modifier: peut(role, "ebenisterie.update"),
    publier: peut(role, "ebenisterie.publish"),
    archiver: peut(role, "ebenisterie.publish"),
    lireMedias: peut(role, "media.read"),
  };
}

/** Vrai dès qu'un geste autre que la lecture est possible. */
export function auMoinsUneAction(
  capacites: CapacitesEbenisterie
): boolean {
  return (
    capacites.creer || capacites.modifier || capacites.publier || capacites.archiver
  );
}

/**
 * Vrai si une ligne peut porter au moins une action.
 *
 * La création n'est pas une action de ligne : une colonne « Actions » vide
 * parce que le rôle peut seulement créer serait un contresens visuel. La table
 * utilise donc ce test, plus étroit que `auMoinsUneAction`.
 */
export function actionsLignePossibles(
  capacites: CapacitesEbenisterie
): boolean {
  return (
    capacites.modifier || capacites.publier || capacites.archiver
  );
}
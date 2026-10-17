import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

/**
 * Ce que le rôle courant a le droit de faire dans l'écran des sections.
 *
 * Décidé une fois, à un seul endroit : sans cela, la colonne d'actions et
 * chaque bouton referaient le test chacun pour soi, et une divergence
 * laisserait un bouton visible dans une colonne censée ne pas exister.
 *
 * Rappel du cahier §28.2 : ceci est de l'affichage. La vérification qui
 * protège est celle du service, pas celle du navigateur.
 */
export interface CapacitesSections {
  /** Voir l'écran et lire la liste (sections.read). */
  lire: boolean;
  /** Ouvrir la création et enregistrer (sections.create + lire). */
  creer: boolean;
  /** Ouvrir l'édition et enregistrer (sections.update). */
  modifier: boolean;
  publier: boolean;
  activer: boolean;
  archiver: boolean;
  deplacer: boolean;
}

export function capacitesSections(role: RoleKey): CapacitesSections {
  return {
    lire: peut(role, "sections.read"),
    creer: peut(role, "sections.create"),
    modifier: peut(role, "sections.update"),
    publier: peut(role, "sections.publish"),
    activer: peut(role, "sections.update"),
    archiver: peut(role, "sections.archive"),
    deplacer: peut(role, "sections.reorder"),
  };
}

/** Vrai si au moins une action est offerte : sinon la colonne n'a pas lieu d'être. */
export function auMoinsUneAction(capacites: CapacitesSections): boolean {
  return (
    capacites.modifier ||
    capacites.publier ||
    capacites.activer ||
    capacites.archiver ||
    capacites.deplacer
  );
}

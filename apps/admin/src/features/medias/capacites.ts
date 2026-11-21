import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

/**
 * Ce que le rôle courant a le droit de faire dans la médiathèque.
 *
 * Décidé une fois, à un seul endroit : sans cela, la barre d'actions et chaque
 * bouton referaient le test chacun pour soi, et une divergence laisserait
 * afficher un bouton dans une barre censée ne pas exister.
 *
 * Rappel du cahier §28.1 : ceci est de l'affichage. La vérification qui protège
 * est celle du service, pas celle du navigateur.
 */
export interface CapacitesMedias {
  /** Voir l'écran et lire la bibliothèque (media.read). */
  lire: boolean;
  /** Ouvrir le tiroir d'import et déposer (media.upload). */
  importer: boolean;
  /** Ouvrir le dialogue et enregistrer (media.update). */
  modifier: boolean;
  /** Archiver un média inutilisé (media.delete). */
  archiver: boolean;
}

export function capacitesMedias(role: RoleKey): CapacitesMedias {
  return {
    lire: peut(role, "media.read"),
    importer: peut(role, "media.upload"),
    modifier: peut(role, "media.update"),
    archiver: peut(role, "media.delete"),
  };
}
import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

export interface CapacitesImmobilier {
  lire: boolean;
  creer: boolean;
  modifier: boolean;
  publier: boolean;
  archiver: boolean;
  lireMedias: boolean;
}

export function capacitesImmobilier(role: RoleKey): CapacitesImmobilier {
  return {
    lire: peut(role, "immobilier.read"),
    creer: peut(role, "immobilier.create"),
    modifier: peut(role, "immobilier.update"),
    publier: peut(role, "immobilier.publish"),
    archiver: peut(role, "immobilier.publish"),
    lireMedias: peut(role, "media.read"),
  };
}

export function auMoinsUneAction(capacites: CapacitesImmobilier): boolean {
  return (
    capacites.creer || capacites.modifier || capacites.publier || capacites.archiver
  );
}

export function actionsLignePossibles(capacites: CapacitesImmobilier): boolean {
  return capacites.modifier || capacites.publier || capacites.archiver;
}

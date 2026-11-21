import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

/**
 * Ce que le rôle courant peut faire sur la relation client.
 *
 * Un lead ne se « publie » pas : sa progression est une machine à états.
 * Les trois transitions opérationnelles suivent donc `leads.update`, tandis
 * la création et l'assignation gardent leurs droits propres. Décider ici, une
 * fois, évite qu'une ligne propose un geste que le service refusera.
 */
export interface CapacitesLeads {
  lire: boolean;
  creer: boolean;
  modifier: boolean;
  qualifier: boolean;
  depublier: boolean;
  convertir: boolean;
  perdre: boolean;
  lireMedias: boolean;
}

export function capacitesLeads(role: RoleKey): CapacitesLeads {
  return {
    lire: peut(role, "leads.read"),
    creer: peut(role, "leads.create"),
    modifier: peut(role, "leads.update"),
    qualifier: peut(role, "leads.update"),
    depublier: peut(role, "leads.update"),
    convertir: peut(role, "leads.update"),
    perdre: peut(role, "leads.update"),
    lireMedias: peut(role, "media.read"),
  };
}

export function auMoinsUneAction(capacites: CapacitesLeads): boolean {
  return (
    capacites.creer ||
    capacites.modifier ||
    capacites.qualifier ||
    capacites.depublier ||
    capacites.convertir ||
    capacites.perdre
  );
}

export function actionsLignePossibles(capacites: CapacitesLeads): boolean {
  return (
    capacites.modifier ||
    capacites.qualifier ||
    capacites.depublier ||
    capacites.convertir ||
    capacites.perdre
  );
}

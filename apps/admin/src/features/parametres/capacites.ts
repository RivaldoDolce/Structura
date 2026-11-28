import { peut } from "@contracts/permissions";

import type { ActeurUtilisateurs } from "@/domaine/utilisateurs";

/** Les deux gestes du module, dérivés du contrat de permissions. */
export interface CapacitesParametres {
  lire: boolean;
  modifier: boolean;
}

export function capacitesParametres(acteur: ActeurUtilisateurs): CapacitesParametres {
  return {
    lire: peut(acteur.role, "settings.read"),
    modifier: peut(acteur.role, "settings.update"),
  };
}

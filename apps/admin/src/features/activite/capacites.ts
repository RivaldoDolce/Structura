import { peut } from "@contracts/permissions";

import type { ActeurUtilisateurs } from "@/domaine/utilisateurs";

/** Le journal est réservé aux profils qui peuvent lire l'audit. */
export function capacitesActivite(acteur: ActeurUtilisateurs): { lire: boolean } {
  return { lire: peut(acteur.role, "audit.read") };
}

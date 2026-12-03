import { peut } from "@contracts/permissions";

import {
  peutAgirSur,
  rolesAttribuables,
  verifierModificationIdentite,
  verifierReactivation,
  verifierRevocation,
} from "@/domaine/utilisateurs";

import type { ActeurUtilisateurs } from "@/domaine/utilisateurs";
import type { RoleKey } from "@contracts/roles";
import type { UtilisateurGestion } from "@/schemas/utilisateurs";

/**
 * Ce que la session peut faire, compte par compte.
 *
 * La permission dit le geste ; la hiérarchie dit sur qui. Les deux sont
 * nécessaires : un `ADMIN` a `users.update` et ne peut pourtant pas toucher
 * un pair. Les fonctions de portée viennent du domaine, jamais d'une copie
 * locale.
 */
export interface CapacitesUtilisateurs {
  lire: boolean;
  modifier: boolean;
  gererRoles: boolean;
  rolesAttribuables: readonly RoleKey[];
  peutModifierIdentite: (cible: UtilisateurGestion) => boolean;
  /**
   * Le type ne demande que ce que la règle lit : un compte de test hors
   * annuaire peut donc être interrogé, ce qui est utile au sommet unique.
   */
  peutChangerRole: (cible: Pick<UtilisateurGestion, "id" | "role" | "statut">) => boolean;
  peutRevoquer: (cible: UtilisateurGestion) => boolean;
  peutReactiver: (cible: UtilisateurGestion) => boolean;
}

export function capacitesUtilisateurs(
  acteur: ActeurUtilisateurs
): CapacitesUtilisateurs {
  const lire = peut(acteur.role, "users.read");
  const modifier = peut(acteur.role, "users.update");
  const gererRoles = peut(acteur.role, "users.manageRoles");

  return {
    lire,
    modifier,
    gererRoles,
    rolesAttribuables: gererRoles ? rolesAttribuables(acteur.role) : [],
    peutModifierIdentite: (cible) =>
      modifier && verifierModificationIdentite(acteur, cible) === null,
    peutChangerRole: (cible) =>
      gererRoles && cible.statut !== "REVOQUE" && peutAgirSur(acteur, cible),
    peutRevoquer: (cible) =>
      modifier && verifierRevocation(acteur, cible) === null,
    peutReactiver: (cible) =>
      modifier && verifierReactivation(acteur, cible) === null,
  };
}

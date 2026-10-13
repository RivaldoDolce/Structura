import { permissionsDu } from "@contracts/permissions";
import type { RoleKey } from "@contracts/roles";

import type { EntreeNavigation, GroupeNavigation } from "@/types/navigation";

/**
 * Filtrage ergonomique de la navigation (cahier §28.2).
 *
 * Masquer une entrée n'est pas une protection : le service API revérifiera
 * chaque requête. Ce filtre existe pour qu'un utilisateur ne clique jamais sur
 * une action qui lui sera refusée, et pour qu'un rôle ne voie jamais un écran
 * dont il n'a rien à faire.
 */

/** Rôles d'administration générale, seuls habilités aux modules non cadrés. */
const ROLES_ADMINISTRATION: readonly RoleKey[] = ["ADMIN", "SUPER_ADMIN"];

/**
 * Vrai si le rôle doit voir l'entrée.
 *
 * `permission: null` signifie que le cahier §28.1 ne définit pas encore de
 * droit pour ce module. L'entrée est alors réservée aux rôles
 * d'administration — échec par défaut : on n'expose pas un module dont les
 * droits n'ont pas été écrits.
 */
export function estAccessible(entree: EntreeNavigation, role: RoleKey): boolean {
  if (entree.permission === null) {
    return ROLES_ADMINISTRATION.includes(role);
  }
  return permissionsDu(role).includes(entree.permission);
}

/** Retire les entrées interdites au rôle. Les modules non livrés sont conservés. */
export function filtrerEntrees(entrees: EntreeNavigation[], role: RoleKey): EntreeNavigation[] {
  return entrees.filter((entree) => estAccessible(entree, role));
}

/** Idem, en supprimant les groupes qui n'ont plus aucune entrée visible. */
export function filtrerGroupes(groupes: GroupeNavigation[], role: RoleKey): GroupeNavigation[] {
  return groupes
    .map((groupe) => ({ ...groupe, entrees: filtrerEntrees(groupe.entrees, role) }))
    .filter((groupe) => groupe.entrees.length > 0);
}

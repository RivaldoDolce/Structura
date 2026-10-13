import { permissionsDu } from "@contracts/permissions";
import type { RoleKey } from "@contracts/roles";

import type { SessionAdmin } from "@/schemas/admin";

/**
 * Session de démonstration du repository mock.
 *
 * Le rôle est un paramètre : c'est ainsi que les tests vérifient le filtrage de
 * navigation et l'état « permission insuffisante » sans fabriquer de faux
 * comptes ni d'écran de connexion avant la Phase 6.
 */

export const UTILISATEUR_DEMO = {
  id: "3f1a2b7c-9d4e-4f60-8a1b-2c3d4e5f6a7b",
  prenom: "Aïssa",
  nom: "Mballa",
  email: "aissa.mballa@structura.cm",
  derniereConnexion: "2026-09-28T07:15:00.000Z",
} as const;

/** Session complète pour un rôle donné : permissions toujours dérivées du contrat. */
export function sessionPourRole(role: RoleKey): SessionAdmin {
  return {
    utilisateur: { ...UTILISATEUR_DEMO, role },
    permissions: [...permissionsDu(role)],
  };
}

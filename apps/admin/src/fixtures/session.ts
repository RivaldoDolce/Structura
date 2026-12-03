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
  prenom: "Samuel",
  nom: "Talla",
  email: "samuel.talla@structura.cm",
  derniereConnexion: "2026-09-28T07:15:00.000Z",
} as const;

/**
 * Sommet de substitution, pour les tests de hiérarchie uniquement.
 *
 * Samuel Talla est l'unique super administrateur de la plateforme : la
 * fixture doit le dire. Pour prouver qu'un pair ne se déclasse pas, un compte
 * de test au même rang est forgé hors annuaire, avec un identifiant qui
 * n'appartient à personne. La règle reste testée sans que les données de
 * démonstration contredisent l'invariant.
 */
export const PAIR_SUPER_ADMIN = {
  id: "00000000-0000-4000-8000-0000000000ad",
  prenom: "Hélène",
  nom: "Ayissi",
  email: "helene.ayissi@structura.cm",
  role: "SUPER_ADMIN",
  statut: "ACTIF",
  derniereConnexion: "2026-09-20T08:00:00.000Z",
} as const;

/** Session complète pour un rôle donné : permissions toujours dérivées du contrat. */
export function sessionPourRole(role: RoleKey): SessionAdmin {
  return {
    utilisateur: { ...UTILISATEUR_DEMO, role },
    permissions: [...permissionsDu(role)],
  };
}

/**
 * Rôles métier de Structura — contrat partagé site / admin / API.
 *
 * Source unique : `src/shared/constants/roles.ts` y était déplacé car jamais
 * importé depuis sa position d'origine, tandis que `src/shared/types/index.ts`
 * recopiait la même union en dur. Une seule définition des quatre rôles
 * (cahier §28, décision K) : un rôles renommé doit casser un build, pas
 * silencieusement diverger entre deux applications.
 */

export const ROLES = {
  CLIENT: { label: "Client", description: "Accès à l'espace client" },
  CHEF_DE_PROJET: { label: "Chef de projet", description: "Gestion de chantiers" },
  ADMIN: { label: "Administrateur", description: "Gestion complète de la plateforme" },
  SUPER_ADMIN: { label: "Super administrateur", description: "Contrôle total" },
} as const;

export type RoleKey = keyof typeof ROLES;

export const ROLE_HIERARCHY: Record<RoleKey, number> = {
  CLIENT: 0,
  CHEF_DE_PROJET: 1,
  ADMIN: 2,
  SUPER_ADMIN: 3,
};

/** Vrai si `userRole` atteint au moins le niveau `requiredRole`. */
export function hasMinimumRole(userRole: RoleKey, requiredRole: RoleKey): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

/** Garde d'exécution : une valeur venue d'un transport n'est jamais supposée valide. */
export function estRoleConnu(valeur: unknown): valeur is RoleKey {
  return typeof valeur === "string" && Object.prototype.hasOwnProperty.call(ROLES, valeur);
}

import { estRoleConnu, type RoleKey } from "../../../packages/contracts/roles";

/**
 * Politique d autorisation du backend.
 *
 * Elle est volontairement distincte de `packages/contracts/permissions.ts`,
 * qui pilote le filtrage ergonomique de l interface admin. Cette derniere est
 * plus permissive que le guide (devis pour le chef de projet, commerce pour
 * l administrateur) et ne doit jamais servir d autorite serveur.
 *
 * Regle : aucun droit par defaut, aucun role inconnu accepte.
 */
export const BACKEND_PERMISSIONS = [
  "dashboard.read",
  "projects.read.all",
  "projects.read.assigned",
  "projects.update",
  "projects.progress.update",
  "projects.tasks.manage",
  "projects.assign",
  "projects.create",
  "reports.read",
  "reports.publish",
  "incidents.read",
  "incidents.create",
  "media.read",
  "media.upload",
  "quotes.read",
  "quotes.create",
  "quotes.update",
  "finance.read",
  "users.read",
  "users.manage",
  "maintenance.read",
  "maintenance.manage",
  "technical.logs.read",
  "audit.read",
] as const;

export type BackendPermission = (typeof BACKEND_PERMISSIONS)[number];

const PERMISSIONS_CONNUES = new Set<string>(BACKEND_PERMISSIONS);

/** Proprietaire : seule autorite sur les donnees commerciales et les comptes. */
const MATRICE_PERMISSIONS: Record<RoleKey, readonly BackendPermission[]> = {
  CLIENT: [],

  CHEF_DE_PROJET: [
    "dashboard.read",
    "projects.read.assigned",
    "projects.progress.update",
    "projects.tasks.manage",
    "reports.read",
    "reports.publish",
    "incidents.read",
    "incidents.create",
    "media.read",
    "media.upload",
  ],

  // Administrateur technique : plateforme et maintenance, jamais le commerce.
  ADMIN: ["dashboard.read", "maintenance.read", "maintenance.manage", "technical.logs.read"],

  SUPER_ADMIN: [...BACKEND_PERMISSIONS],
};

export type BackendRole = RoleKey;

export function isBackendRole(value: unknown): value is BackendRole {
  return estRoleConnu(value);
}

function isBackendPermission(value: unknown): value is BackendPermission {
  return typeof value === "string" && PERMISSIONS_CONNUES.has(value);
}

/** Un compte interne est soumis a l exigence MFA renforcee. */
export function isInternalRole(role: string): boolean {
  return isBackendRole(role) && role !== "CLIENT";
}

/** Permissions effectives ; un role inconnu ne recoit rien. */
export function permissionsFor(role: string): readonly BackendPermission[] {
  if (!isBackendRole(role)) {
    return [];
  }
  return MATRICE_PERMISSIONS[role];
}

/** Teste une permission ; toute valeur inconnue est refusee. */
export function can(role: string, permission: string): boolean {
  if (!isBackendRole(role) || !isBackendPermission(permission)) {
    return false;
  }
  return MATRICE_PERMISSIONS[role].includes(permission);
}

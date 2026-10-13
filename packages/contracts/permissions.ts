import { ROLES } from "./roles";
import type { RoleKey } from "./roles";

/**
 * Catalogue et matrice des permissions (cahier §28.1).
 *
 * Deux consommateurs, une seule vérité : l'application admin s'en sert pour le
 * filtrage ergonomique de la navigation, le service API s'en servira en Phase 6
 * pour revérifier chaque mutation côté serveur (§28.2). Masquer un bouton n'a
 * jamais protégé quoi que ce soit : cette matrice décrit ce que le backend
 * devra refuser, pas seulement ce que le navigateur affichera.
 */

export const PERMISSIONS = [
  // Supervision
  "dashboard.read",
  // Structure éditoriale
  "sections.read",
  "sections.create",
  "sections.update",
  "sections.publish",
  "sections.archive",
  "sections.reorder",
  "categories.read",
  "categories.create",
  "categories.update",
  "categories.move",
  "categories.publish",
  // Contenu générique
  "content.read",
  "content.create",
  "content.update",
  "content.publish",
  "content.archive",
  // Médiathèque
  "media.read",
  "media.upload",
  "media.update",
  "media.delete",
  // Catalogue
  "plans.read",
  "plans.create",
  "plans.update",
  "plans.publish",
  // Relation client
  "leads.read",
  "leads.update",
  "leads.assign",
  // Administration
  "users.read",
  "users.update",
  "users.manageRoles",
  "settings.read",
  "settings.update",
  "audit.read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Rôles exclus du back-office : le client n'a aucun droit d'administration.
 * Le tableau existe explicitement plutôt que par omission, pour qu'un rôle
 * ajouté plus tard exige une décision écrite ici.
 */
export const MATRICE_PERMISSIONS: Record<RoleKey, readonly Permission[]> = {
  CLIENT: [],

  CHEF_DE_PROJET: [
    "dashboard.read",
    "sections.read",
    "categories.read",
    "content.read",
    "media.read",
    "plans.read",
    "leads.read",
    "leads.update",
  ],

  ADMIN: PERMISSIONS.filter((permission) => permission !== "users.manageRoles"),

  SUPER_ADMIN: PERMISSIONS,
};

/** Permissions effectives d'un rôle. */
export function permissionsDu(role: RoleKey): readonly Permission[] {
  return MATRICE_PERMISSIONS[role];
}

/**
 * Teste une permission. Toute clé inconnue échoue : une permission forgée ou
 * mal traduite ne peut jamais ouvrir un accès par accident.
 */
export function peut(role: RoleKey, permission: Permission): boolean {
  const accordees = MATRICE_PERMISSIONS[role];
  if (!accordees) {
    return false;
  }
  return accordees.includes(permission);
}

/** Étiquettes des permissions, pour les écrans de détail de rôle. */
export const LIBELLES_PERMISSIONS: Record<Permission, string> = {
  "dashboard.read": "Consulter le tableau de bord",
  "sections.read": "Consulter les sections",
  "sections.create": "Créer une section",
  "sections.update": "Modifier une section",
  "sections.publish": "Publier une section",
  "sections.archive": "Archiver une section",
  "sections.reorder": "Réordonner les sections",
  "categories.read": "Consulter les catégories",
  "categories.create": "Créer une catégorie",
  "categories.update": "Modifier une catégorie",
  "categories.move": "Déplacer une catégorie",
  "categories.publish": "Publier une catégorie",
  "content.read": "Consulter les contenus",
  "content.create": "Créer un contenu",
  "content.update": "Modifier un contenu",
  "content.publish": "Publier un contenu",
  "content.archive": "Archiver un contenu",
  "media.read": "Consulter la médiathèque",
  "media.upload": "Téléverser un média",
  "media.update": "Modifier un média",
  "media.delete": "Supprimer un média",
  "plans.read": "Consulter les plans",
  "plans.create": "Créer un plan",
  "plans.update": "Modifier un plan",
  "plans.publish": "Publier un plan",
  "leads.read": "Consulter les leads",
  "leads.update": "Modifier un lead",
  "leads.assign": "Assigner un lead",
  "users.read": "Consulter les utilisateurs",
  "users.update": "Modifier un utilisateur",
  "users.manageRoles": "Gérer les rôles",
  "settings.read": "Consulter les paramètres",
  "settings.update": "Modifier les paramètres",
  "audit.read": "Consulter le journal d'audit",
};

/** Libellé sûr : une permission non étiquetée affiche sa clé, jamais un trou. */
export function libellePermission(permission: Permission): string {
  return LIBELLES_PERMISSIONS[permission] ?? permission;
}

/** Nombre de rôles auxquels une permission est accordée — utile aux écrans de rôle. */
export function rolesAyantPermission(permission: Permission): RoleKey[] {
  return (Object.keys(MATRICE_PERMISSIONS) as RoleKey[]).filter((role) =>
    permissionsDu(role).includes(permission)
  );
}

/** Libellé du rôle, délégué au contrat partagé pour éviter une seconde table. */
export function libelleRole(role: RoleKey): string {
  return ROLES[role].label;
}

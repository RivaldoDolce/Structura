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
  // Portfolio
  "portfolio.read",
  "portfolio.create",
  "portfolio.update",
  "portfolio.publish",
  "portfolio.archive",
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
  // Ébénisterie
  "ebenisterie.read",
  "ebenisterie.create",
  "ebenisterie.update",
  "ebenisterie.publish",
  // Immobilier
  "immobilier.read",
  "immobilier.create",
  "immobilier.update",
  "immobilier.publish",
  // Relation client
  "leads.read",
  "leads.create",
  "leads.update",
  "leads.assign",
  "devis.read",
  "devis.create",
  "devis.update",
  "devis.publish",
  // Commerce : commandes et paiements
  "commandes.read",
  "commandes.update",
  "paiements.read",
  "paiements.reconcile",
  "paiements.refund",
  // Opérations : chantiers et tâches
  "chantiers.read",
  "chantiers.update",
  "chantiers.finance",
  "taches.read",
  "taches.create",
  "taches.update",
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
    "portfolio.read",
    "media.read",
    "plans.read",
    "ebenisterie.read",
    "immobilier.read",
    "leads.read",
    "leads.update",
    "devis.read",
    "chantiers.read",
    "chantiers.update",
    "taches.read",
    "taches.create",
    "taches.update",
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
  "portfolio.read": "Consulter le portfolio",
  "portfolio.create": "Créer un projet du portfolio",
  "portfolio.update": "Modifier un projet du portfolio",
  "portfolio.publish": "Publier un projet du portfolio",
  "portfolio.archive": "Archiver un projet du portfolio",
  "media.read": "Consulter la médiathèque",
  "media.upload": "Téléverser un média",
  "media.update": "Modifier un média",
  "media.delete": "Supprimer un média",
  "plans.read": "Consulter les plans",
  "plans.create": "Créer un plan",
  "plans.update": "Modifier un plan",
  "plans.publish": "Publier un plan",
  "ebenisterie.read": "Consulter les produits d'ébénisterie",
  "ebenisterie.create": "Créer un produit d'ébénisterie",
  "ebenisterie.update": "Modifier un produit d'ébénisterie",
  "ebenisterie.publish": "Publier un produit d'ébénisterie",
  "immobilier.read": "Consulter les biens immobiliers",
  "immobilier.create": "Créer un bien immobilier",
  "immobilier.update": "Modifier un bien immobilier",
  "immobilier.publish": "Publier un bien immobilier",
  "leads.read": "Consulter les leads",
  "leads.create": "Créer un lead",
  "leads.update": "Modifier un lead",
  "leads.assign": "Assigner un lead",
  "devis.read": "Consulter les devis",
  "devis.create": "Créer un devis",
  "devis.update": "Modifier un devis",
  "devis.publish": "Qualifier et faire évoluer un devis",
  "commandes.read": "Consulter les commandes",
  "commandes.update": "Faire évoluer une commande",
  "paiements.read": "Consulter les paiements",
  "paiements.reconcile": "Réconcilier un paiement",
  "paiements.refund": "Rembourser un paiement",
  "chantiers.read": "Consulter les chantiers",
  "chantiers.update": "Faire évoluer un chantier",
  "chantiers.finance": "Consulter et engager les dépenses d’un chantier",
  "taches.read": "Consulter les tâches",
  "taches.create": "Créer une tâche",
  "taches.update": "Modifier et faire évoluer une tâche",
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

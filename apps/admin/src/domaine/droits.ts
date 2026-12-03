import { LIBELLES_PERMISSIONS } from "@contracts/permissions";

import type { Permission } from "@contracts/permissions";

/**
 * Traduire une permission en quelque chose qu'un humain lit.
 *
 * La session arrive avec un tableau de clés (`leads.update`, `users.manageRoles`).
 * C'est la forme qu'il faut au contrôle d'accès, et celle qu'il ne faut pas à
 * l'écran : personne ne parcourt soixante-trois clés pour savoir ce qu'il a le
 * droit de faire. Les familles ci-dessous racontent l'ordre du travail —
 * piloter, publier, construire, vendre, exécuter, administrer — et non
 * l'ordre alphabétique des constantes.
 *
 * Une permission du contrat qui ne se rattacherait à aucune racine deviendrait
 * invisible à l'écran : le test d'orphelines (`__tests__/droits.test.ts`) rend
 * cet oubli bruyant plutôt que silencieux.
 */

export interface FamilleDeDroits {
  readonly libelle: string;
  /** Préfixes de clés rattachés à la famille, sans le point. */
  readonly racines: readonly string[];
}

/** Ordre d'affichage : du pilotage vers la fin de la chaîne de valeur. */
export const FAMILLES_DE_DROITS: readonly FamilleDeDroits[] = [
  { libelle: "Pilotage", racines: ["dashboard", "audit"] },
  { libelle: "Contenu", racines: ["sections", "categories", "content", "portfolio", "media"] },
  { libelle: "Catalogue", racines: ["plans", "ebenisterie", "immobilier"] },
  { libelle: "Avant-vente", racines: ["leads", "devis"] },
  { libelle: "Ventes", racines: ["commandes", "paiements"] },
  { libelle: "Chantiers", racines: ["chantiers", "taches"] },
  { libelle: "Administration", racines: ["users", "settings"] },
];

export interface DroitDetaille {
  /** Clé du contrat, pour un `key` de liste. */
  readonly permission: Permission;
  /** Libellé du contrat, pour l'écran. */
  readonly libelle: string;
}

export interface GroupeDeDroits {
  readonly famille: string;
  /** Dans l'ordre de la matrice des permissions, jamais trié à la main. */
  readonly droits: readonly DroitDetaille[];
}

/**
 * Filtre les clés que le contrat ne connaît pas.
 *
 * La session viendra d'un transport HTTP : une permission forgée ou mal
 * traduite ne doit jamais s'afficher comme un droit. Elle est écartée ici, et
 * `peut()` l'écarte côté contrôle d'accès — la liste à l'écran et la règle
 * réelle gardent ainsi le même périmètre.
 */
export function permissionsConnues(permissions: readonly string[]): Permission[] {
  return permissions.filter((permission): permission is Permission =>
    Object.prototype.hasOwnProperty.call(LIBELLES_PERMISSIONS, permission)
  );
}

function racineDe(permission: Permission): string {
  return permission.split(".")[0]!;
}

/**
 * Regroupe des permissions par famille, dans l'ordre de `FAMILLES_DE_DROITS`.
 *
 * Une famille sans droit n'est pas renvoyée : un titre vide ferait croire à
 * l'opérateur qu'on lui cache quelque chose. Les permissions sont rendues avec
 * leur libellé du contrat, jamais reformulées ici — la source de la vérité des
 * mots reste `@contracts/permissions`.
 */
export function groupesDeDroits(permissions: readonly string[]): GroupeDeDroits[] {
  const connues = permissionsConnues(permissions);
  return FAMILLES_DE_DROITS.map((famille) => ({
    famille: famille.libelle,
    droits: connues
      .filter((permission) => famille.racines.includes(racineDe(permission)))
      .map((permission) => ({ permission, libelle: LIBELLES_PERMISSIONS[permission] })),
  })).filter((groupe) => groupe.droits.length > 0);
}

/** Combien de droits, et de familles : sert au résumé de la session. */
export function resuméDeDroits(permissions: readonly string[]): string {
  const connues = permissionsConnues(permissions);
  const familles = groupesDeDroits(connues).length;
  if (familles === 0) {
    return "Aucun droit";
  }
  return `${connues.length} droits sur ${familles} familles`;
}

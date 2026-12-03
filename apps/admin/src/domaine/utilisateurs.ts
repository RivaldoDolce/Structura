/**
 * Règles pures de l'annuaire des comptes.
 *
 * Le back-office ne décide pas qui a le droit d'agir : il lit la règle ici,
 * et le dépôt la rejoue avant d'écrire. Une seule fonction d'autorité, donc
 * un seul endroit à corriger le jour où la politique change.
 */

import { ROLE_HIERARCHY, ROLES } from "@contracts/roles";

import type { RoleKey } from "@contracts/roles";
import type {
  FiltresUtilisateurs,
  UtilisateurGestion,
} from "@/schemas/utilisateurs";

/* ------------------------------------------------------------------ */
/* Vocabulaire                                                         */
/* ------------------------------------------------------------------ */

export const STATUTS_UTILISATEUR = ["ACTIF", "INVITE", "REVOQUE"] as const;

export type StatutUtilisateur = (typeof STATUTS_UTILISATEUR)[number];

export const LIBELLES_STATUTS_UTILISATEUR: Record<StatutUtilisateur, string> = {
  ACTIF: "Actif",
  INVITE: "Invité",
  REVOQUE: "Révoqué",
};

export const LONGUEUR_NOM_UTILISATEUR_MAX = 80;
export const LONGUEUR_PRENOM_UTILISATEUR_MAX = 60;
export const LONGUEUR_TELEPHONE_UTILISATEUR_MAX = 30;
export const LONGUEUR_PAYS_UTILISATEUR_MAX = 56;
export const LONGUEUR_RECHERCHE_UTILISATEUR_MAX = 120;

/* ------------------------------------------------------------------ */
/* Identité                                                            */
/* ------------------------------------------------------------------ */

/** Nom d'usage : prénom et nom, sans espace superflu. */
export function nomComplet(utilisateur: Pick<UtilisateurGestion, "prenom" | "nom">): string {
  return [utilisateur.prenom, utilisateur.nom].filter(Boolean).join(" ").trim();
}

/**
 * Forme compacte d'un numéro : les séparateurs de lecture ne sont pas une
 * donnée. Le service stocke la forme compacte, l'écran la remet en forme.
 */
export function normaliserTelephone(valeur: string | null): string | null {
  if (valeur === null) {
    return null;
  }
  const compact = valeur.replace(/[\s.\-()]/g, "");
  return compact.length === 0 ? null : compact;
}

/**
 * Un numéro valide porte 8 à 15 chiffres, avec un indicatif facultatif.
 * Les séparateurs usuels sont tolérés en saisie puis retirés au stockage.
 */
export function telephoneValide(valeur: string | null): boolean {
  if (valeur === null) {
    return true;
  }
  const compact = normaliserTelephone(valeur);
  return compact !== null && /^\+?\d{8,15}$/.test(compact);
}

/* ------------------------------------------------------------------ */
/* Autorité                                                            */
/* ------------------------------------------------------------------ */

export interface ActeurUtilisateurs {
  id: string;
  role: RoleKey;
}

export type RaisonRefusGestion =
  | "SOI_MEME"
  | "GESTION_ROLES_INTERDITE"
  | "HORS_PORTEE"
  | "ROLE_NON_ATTRIBUABLE"
  | "COMPTE_REVOQUE"
  | "DEJA_REVOQUE"
  | "DEJA_ACTIF";

export const MESSAGES_REFUS_GESTION: Record<RaisonRefusGestion, string> = {
  GESTION_ROLES_INTERDITE:
    "Votre rôle ne permet pas d’attribuer un rôle. Seul un super administrateur peut modifier les privilèges d’un compte.",
  SOI_MEME:
    "Vous ne pouvez ni changer votre propre rôle ni révoquer votre propre compte depuis cet écran.",
  HORS_PORTEE:
    "Ce compte est de niveau égal ou supérieur au vôtre : seule une autorité supérieure peut le modifier.",
  ROLE_NON_ATTRIBUABLE:
    "Ce rôle n'est pas attribuable à votre niveau d'autorité.",
  COMPTE_REVOQUE: "Réactivez ce compte avant de changer son rôle.",
  DEJA_REVOQUE: "Ce compte est déjà révoqué.",
  DEJA_ACTIF: "Ce compte n'est pas révoqué.",
};

export function messageRefusGestion(raison: RaisonRefusGestion): string {
  return MESSAGES_REFUS_GESTION[raison];
}

export function rangUtilisateur(role: RoleKey): number {
  return ROLE_HIERARCHY[role];
}

/**
 * Rôles qu'un acteur peut attribuer : strictement inférieurs au sien.
 *
 * `SUPER_ADMIN` n'apparaît donc jamais dans la liste : c'est un rôle
 * d'amorçage, pas une promotion offerte par l'interface.
 */
export function rolesAttribuables(role: RoleKey): RoleKey[] {
  return (Object.keys(ROLES) as RoleKey[])
    .filter((candidat) => rangUtilisateur(candidat) < rangUtilisateur(role))
    .sort((gauche, droite) => rangUtilisateur(gauche) - rangUtilisateur(droite));
}

/** Vrai si l'acteur peut gérer ce compte (hors lui-même). */
export function peutAgirSur(
  acteur: ActeurUtilisateurs,
  cible: Pick<UtilisateurGestion, "id" | "role">
): boolean {
  return (
    acteur.id !== cible.id && rangUtilisateur(acteur.role) > rangUtilisateur(cible.role)
  );
}

/**
 * Éditer son propre prénom ou son téléphone est légitime ; éditer celui d'un
 * pair ou d'un supérieur ne l'est pas.
 */
export function verifierModificationIdentite(
  acteur: ActeurUtilisateurs,
  cible: Pick<UtilisateurGestion, "id" | "role">
): RaisonRefusGestion | null {
  if (acteur.id === cible.id) {
    return null;
  }
  return peutAgirSur(acteur, cible) ? null : "HORS_PORTEE";
}

export function verifierChangementRole(
  acteur: ActeurUtilisateurs,
  cible: Pick<UtilisateurGestion, "id" | "role" | "statut">,
  nouveauRole: RoleKey
): RaisonRefusGestion | null {
  if (acteur.id === cible.id) {
    return "SOI_MEME";
  }
  if (!peutAgirSur(acteur, cible)) {
    return "HORS_PORTEE";
  }
  if (cible.statut === "REVOQUE") {
    return "COMPTE_REVOQUE";
  }
  if (!rolesAttribuables(acteur.role).includes(nouveauRole)) {
    return "ROLE_NON_ATTRIBUABLE";
  }
  return null;
}

export function verifierRevocation(
  acteur: ActeurUtilisateurs,
  cible: Pick<UtilisateurGestion, "id" | "role" | "statut">
): RaisonRefusGestion | null {
  if (acteur.id === cible.id) {
    return "SOI_MEME";
  }
  if (!peutAgirSur(acteur, cible)) {
    return "HORS_PORTEE";
  }
  if (cible.statut === "REVOQUE") {
    return "DEJA_REVOQUE";
  }
  return null;
}

export function verifierReactivation(
  acteur: ActeurUtilisateurs,
  cible: Pick<UtilisateurGestion, "id" | "role" | "statut">
): RaisonRefusGestion | null {
  if (acteur.id === cible.id) {
    return "SOI_MEME";
  }
  if (!peutAgirSur(acteur, cible)) {
    return "HORS_PORTEE";
  }
  if (cible.statut !== "REVOQUE") {
    return "DEJA_ACTIF";
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Annuaire                                                            */
/* ------------------------------------------------------------------ */

/**
 * Recherche insensible à la casse et aux accents : « Aissa » doit trouver
 * « Samuel ». Le terme vide ne filtre rien.
 */
export function filtrerUtilisateurs(
  utilisateurs: readonly UtilisateurGestion[],
  filtres: FiltresUtilisateurs
): UtilisateurGestion[] {
  const terme = normaliserRecherche(filtres.recherche);

  return utilisateurs.filter((utilisateur) => {
    if (filtres.role !== null && utilisateur.role !== filtres.role) {
      return false;
    }
    if (filtres.statut !== null && utilisateur.statut !== filtres.statut) {
      return false;
    }
    if (terme.length === 0) {
      return true;
    }

    const corpus = [
      nomComplet(utilisateur),
      utilisateur.email,
      utilisateur.telephone ?? "",
      utilisateur.pays ?? "",
    ];
    return corpus.some((valeur) => normaliserRecherche(valeur).includes(terme));
  });
}

/**
 * Rôle le plus élevé d'abord, puis alphabet : une autorité se lit avant une
 * personne. L'ordre est stable pour deux comptes homonymes.
 */
export function trierUtilisateurs(
  utilisateurs: readonly UtilisateurGestion[]
): UtilisateurGestion[] {
  return [...utilisateurs].sort((gauche, droite) => {
    const parRole = rangUtilisateur(droite.role) - rangUtilisateur(gauche.role);
    if (parRole !== 0) {
      return parRole;
    }
    const parNom = gauche.nom.localeCompare(droite.nom, "fr");
    if (parNom !== 0) {
      return parNom;
    }
    return (gauche.prenom ?? "").localeCompare(droite.prenom ?? "", "fr");
  });
}

export interface MesuresUtilisateurs {
  total: number;
  actifs: number;
  invites: number;
  revoques: number;
}

export function mesuresUtilisateurs(
  utilisateurs: readonly UtilisateurGestion[]
): MesuresUtilisateurs {
  const compter = (statut: StatutUtilisateur) =>
    utilisateurs.filter((utilisateur) => utilisateur.statut === statut).length;

  return {
    total: utilisateurs.length,
    actifs: compter("ACTIF"),
    invites: compter("INVITE"),
    revoques: compter("REVOQUE"),
  };
}

/** Dernière écriture connue, ou absence assumée. */
export function dernierEcrit(utilisateurs: readonly UtilisateurGestion[]): string | null {
  return utilisateurs.reduce<string | null>((derniere, utilisateur) => {
    if (derniere === null || utilisateur.misAJourLe > derniere) {
      return utilisateur.misAJourLe;
    }
    return derniere;
  }, null);
}

function normaliserRecherche(valeur: string): string {
  return valeur
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("fr");
}

/**
 * Pourquoi le rôle d'un compte n'est pas modifiable par cet acteur.
 *
 * La décision et son message sont centralisés ici : les recopier dans l'écran
 * ferait diverger la règle de ce que l'opérateur lit. `null` signifie que le
 * changement est ouvert.
 */
export function raisonRoleNonModifiable(
  acteur: ActeurUtilisateurs,
  cible: Pick<UtilisateurGestion, "id" | "role" | "statut">,
  gestionRoles: boolean
): RaisonRefusGestion | null {
  if (!gestionRoles) {
    return "GESTION_ROLES_INTERDITE";
  }
  if (acteur.id === cible.id) {
    return "SOI_MEME";
  }
  if (!peutAgirSur(acteur, cible)) {
    return "HORS_PORTEE";
  }
  if (cible.statut === "REVOQUE") {
    return "COMPTE_REVOQUE";
  }
  return null;
}

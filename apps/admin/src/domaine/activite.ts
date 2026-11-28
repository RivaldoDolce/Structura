/**
 * Règles pures du journal d'audit.
 *
 * L'écran ne réécrit aucune règle : il lit les libellés et le filtrage ici,
 * puis se contente de rendre. Le tri est volontairement décroissant : un
 * journal se lit du plus récent au plus ancien, jamais dans l'ordre d'insertion.
 */

import { normaliserComparaison } from "@/domaine/texte";

import type { RoleKey } from "@contracts/roles";

import type { EvenementAudit, FiltresActivite } from "@/schemas/activite";

/** Identité minimale de l'auteur d'une écriture, lue depuis la session. */
export interface ActeurAudit {
  id: string;
  role: RoleKey;
  nom: string;
}

export const ACTIONS_AUDIT = [
  "CREATE",
  "UPDATE",
  "PUBLISH",
  "UNPUBLISH",
  "ARCHIVE",
  "DELETE",
  "RESTORE",
  "LOGIN",
  "LOGOUT",
  "ROLE_CHANGE",
  "MEDIA_UPLOAD",
  "MEDIA_DELETE",
  "SETTING_CHANGE",
] as const;

export type ActionAudit = (typeof ACTIONS_AUDIT)[number];

export const ENTITES_AUDIT = [
  "SectionMetier",
  "Contenu",
  "PortfolioProject",
  "MediaAsset",
  "Utilisateur",
  "Parametre",
  "Paiement",
  "Devis",
  "Chantier",
] as const;

export type EntiteAudit = (typeof ENTITES_AUDIT)[number];

export const PERIODES_ACTIVITE = ["24H", "7J", "30J"] as const;

export type PeriodeActivite = (typeof PERIODES_ACTIVITE)[number];

export const LIBELLES_ACTIONS_AUDIT: Record<ActionAudit, string> = {
  CREATE: "Création",
  UPDATE: "Mise à jour",
  PUBLISH: "Publication",
  UNPUBLISH: "Dépublication",
  ARCHIVE: "Archivage",
  DELETE: "Suppression",
  RESTORE: "Restauration",
  LOGIN: "Connexion",
  LOGOUT: "Déconnexion",
  ROLE_CHANGE: "Changement de rôle",
  MEDIA_UPLOAD: "Import de média",
  MEDIA_DELETE: "Suppression de média",
  SETTING_CHANGE: "Réglage modifié",
};

export const LIBELLES_ENTITES_AUDIT: Record<EntiteAudit, string> = {
  SectionMetier: "Section métier",
  Contenu: "Contenu",
  PortfolioProject: "Projet du portfolio",
  MediaAsset: "Média",
  Utilisateur: "Utilisateur",
  Parametre: "Paramètres",
  Paiement: "Paiement",
  Devis: "Devis",
  Chantier: "Chantier",
};

export const LIBELLES_PERIODES_ACTIVITE: Record<PeriodeActivite, string> = {
  "24H": "24 heures",
  "7J": "7 jours",
  "30J": "30 jours",
};

const HEURES_PERIODE: Record<PeriodeActivite, number> = {
  "24H": 24,
  "7J": 24 * 7,
  "30J": 24 * 30,
};

const ACTIONS_SENSIBLES = new Set<ActionAudit>([
  "ROLE_CHANGE",
  "SETTING_CHANGE",
  "DELETE",
  "MEDIA_DELETE",
  "ARCHIVE",
]);

/** Une action qui engage les droits, les réglages ou la suppression. */
export function estActionSensible(action: ActionAudit): boolean {
  return ACTIONS_SENSIBLES.has(action);
}

export function filtrerEvenements(
  evenements: readonly EvenementAudit[],
  filtres: FiltresActivite,
  maintenant: Date = new Date()
): EvenementAudit[] {
  const recherche = normaliserComparaison(filtres.recherche.trim());
  const limite =
    filtres.periode === null
      ? null
      : maintenant.getTime() - HEURES_PERIODE[filtres.periode] * 3_600_000;

  return evenements
    .filter((evenement) => {
      if (filtres.action !== null && evenement.action !== filtres.action) {
        return false;
      }
      if (filtres.entite !== null && evenement.entite !== filtres.entite) {
        return false;
      }
      if (limite !== null && Date.parse(evenement.creeLe) < limite) {
        return false;
      }
      if (recherche.length === 0) {
        return true;
      }
      const texte = normaliserComparaison(
        [
          evenement.acteurNom,
          evenement.resume,
          evenement.entiteId ?? "",
          evenement.action,
          LIBELLES_ACTIONS_AUDIT[evenement.action],
          evenement.entite,
          LIBELLES_ENTITES_AUDIT[evenement.entite],
        ].join(" ")
      );
      return texte.includes(recherche);
    })
    .slice()
    .sort((gauche, droite) => Date.parse(droite.creeLe) - Date.parse(gauche.creeLe));
}

export interface MesuresActivite {
  total: number;
  acteurs: number;
  sensibles: number;
  dernier: EvenementAudit | null;
}

export function mesuresActivite(
  evenements: readonly EvenementAudit[]
): MesuresActivite {
  const tries = evenements
    .slice()
    .sort((gauche, droite) => Date.parse(droite.creeLe) - Date.parse(gauche.creeLe));
  // L'identifiant distingue deux homonymes ; le nom reste le repli quand le
  // compte a été supprimé et que l'écriture n'a plus d'identifiant stable.
  const acteurs = new Set(
    evenements.map(
      (evenement) => evenement.acteurId ?? `nom:${evenement.acteurNom}`
    )
  );

  return {
    total: evenements.length,
    acteurs: acteurs.size,
    sensibles: evenements.filter((evenement) => estActionSensible(evenement.action))
      .length,
    dernier: tries[0] ?? null,
  };
}

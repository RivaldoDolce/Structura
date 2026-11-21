import { POINT_FOCAL_AXES, erreursEdition } from "@/domaine/media";

import { schemaSaisieEditionMedia } from "@/schemas/media";

import type { ChampEdition } from "@/domaine/media";
import type { MediaAsset, SaisieEditionMedia } from "@/schemas/media";

/**
 * Valeurs du dialogue d'édition, telles que l'opérateur les frappe.
 *
 * Tout est chaîne : un champ numérique vide n'est pas zéro, c'est « pas encore
 * saisi ». Le point focal est saisi **en pourcentage** — 40 % se lit, 0,4 se
 * devine — et converti ici, en pur, pour être testé sans DOM. Le rendu ne fait
 * qu'afficher ce que cette fonction décide ; les règles, elles, viennent du
 * domaine, jamais d'une seconde écriture dans le formulaire.
 */

/** Borne du pourcentage, dans l'unité que l'opérateur saisit. */
export const POURCENTAGE_MAX = 100;

const POURCENTAGE_HORS_BORNES = `Le point focal doit rester entre 0 et ${POURCENTAGE_MAX} %.`;

const POURCENTAGE_ILLISIBLE = `Saisissez un pourcentage entre 0 et ${POURCENTAGE_MAX}, ou effacez les deux axes.`;

export interface ValeursMedia {
  titre: string;
  altText: string;
  legende: string;
  dossier: string;
  /** Pourcentage en texte libre : vide signifie « au centre ». */
  pointFocalX: string;
  pointFocalY: string;
}

/** Verdict du formulaire : soit une saisie exploitable, soit des fautes à corriger. */
export interface VerdictEdition {
  saisie: SaisieEditionMedia | null;
  erreurs: Partial<Record<ChampEdition, string>>;
}

/**
 * Formulaire vierge.
 *
 * L'alternative n'est pas pré-remplie : la proposition du nom de fichier
 * appartient au tiroir d'import, où l'opérateur dépose le fichier. Ici, la
 * valeur existante est reprise telle quelle, ou reste vide.
 */
export function valeursVierges(): ValeursMedia {
  return { titre: "", altText: "", legende: "", dossier: "", pointFocalX: "", pointFocalY: "" };
}

/** Pré-remplissage depuis le média lu : aucune valeur n'est inventée. */
export function valeursDepuis(media: MediaAsset): ValeursMedia {
  return {
    titre: media.titre ?? "",
    altText: media.altText ?? "",
    legende: media.legende ?? "",
    dossier: media.dossier ?? "",
    pointFocalX: pourcentageDepuis(media.pointFocalX),
    pointFocalY: pourcentageDepuis(media.pointFocalY),
  };
}

/**
 * Valeurs frappées → saisie du dépôt, avec les fautes champ par champ.
 *
 * Les règles viennent du domaine (`erreursEdition`) ; cette fonction n'ajoute
 * que ce qui lui appartient, la lecture d'un pourcentage. Toutes les fautes
 * sont rendues d'un coup — l'opérateur ne corrige pas au fil des essais.
 */
export function verifier(valeurs: ValeursMedia, media: MediaAsset): VerdictEdition {
  const erreurs: Partial<Record<ChampEdition, string>> = {};

  const x = lirePourcentage(valeurs.pointFocalX);
  const y = lirePourcentage(valeurs.pointFocalY);

  const candidat: SaisieEditionMedia = {
    titre: vider(valeurs.titre),
    altText: vider(valeurs.altText),
    legende: vider(valeurs.legende),
    dossier: vider(valeurs.dossier),
    pointFocalX: ratio(x),
    pointFocalY: ratio(y),
  };

  // Le domaine décide d'abord, le formulaire ensuite : son refus de pourcentage
  // parle la langue de ce que l'opérateur a tapé.
  Object.assign(erreurs, erreursEdition(candidat, media.mimeType));

  const refusFocal = refusPourcentage(x, y);
  if (refusFocal !== null) {
    erreurs.pointFocal = refusFocal;
  }

  if (Object.keys(erreurs).length > 0) {
    return { saisie: null, erreurs };
  }
  // Le schéma est le juge final de la forme : si le domaine et lui divergeaient,
  // cette validation doit échouer bruyamment en test, jamais produire une saisie
  // que le dépôt refuserait une minute plus tard.
  return { saisie: schemaSaisieEditionMedia.parse(candidat), erreurs: {} };
}

/** Un pourcentage tapé, ou son absence. */
interface PourcentageLu {
  vide: boolean;
  /** `NaN` quand le texte n'est pas un nombre ; la saisie recevra alors `null`. */
  valeur: number;
}

function lirePourcentage(brut: string): PourcentageLu {
  // La virgule est acceptée : un clavier francophone la produit sans le vouloir.
  const texte = brut.trim().replace(",", ".");
  if (texte.length === 0) {
    return { vide: true, valeur: Number.NaN };
  }
  return { vide: false, valeur: Number(texte) };
}

/** Motif de refus des pourcentages, ou `null` s'ils sont exploitables. */
function refusPourcentage(x: PourcentageLu, y: PourcentageLu): string | null {
  if (x.vide !== y.vide) {
    return POINT_FOCAL_AXES;
  }
  if (x.vide) {
    return null;
  }
  if (!Number.isFinite(x.valeur) || !Number.isFinite(y.valeur)) {
    return POURCENTAGE_ILLISIBLE;
  }
  const dansBornes =
    [x.valeur, y.valeur].every((valeur) => valeur >= 0 && valeur <= POURCENTAGE_MAX);
  return dansBornes ? null : POURCENTAGE_HORS_BORNES;
}

function ratio(lu: PourcentageLu): number | null {
  if (lu.vide || !Number.isFinite(lu.valeur)) {
    return null;
  }
  // Deux décimales suffisent à un cadrage : au-delà, le faux réglage explose.
  return Math.round((lu.valeur / 100) * 100) / 100;
}

function pourcentageDepuis(valeur: number | null): string {
  return valeur === null ? "" : String(Math.round(valeur * 100));
}

/** « Pas de légende » est un état, « une légende vide » est une faute de saisie. */
function vider(valeur: string): string | null {
  const rognée = valeur.trim();
  return rognée.length > 0 ? rognée : null;
}
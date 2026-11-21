import {
  DOSSIER_INVALIDE,
  dossierValide,
  estMimeAutorise,
  extensionDe,
  natureDe,
  raisonRefusAlt,
  raisonRefusFichier,
} from "@/domaine/media";

import type { SaisieImportMedia } from "@/schemas/media";

/**
 * Préparation d'un lot déposé, avant l'appel au service.
 *
 * Le service reste le seul juge d'un dépôt : cette fonction prépare le terrain
 * et n'écrit rien. Elle décide de trois choses que l'écran ne peut pas décider
 * seul — le refus d'un fichier inadmissible, les dimensions réelles d'une image
 * (M3), et le texte alternatif proposé depuis le nom du fichier (M2).
 *
 * Un fichier déposé est une donnée hostile : rien de ce qui vient du
 * navigateur n'est cru sur parole. Une ligne refusée reste visible et
 * expliquée, elle n'est jamais silencieusement retirée du lot — un operator
 * qui voit cinq fichiers au lieu de six comprend ce qui s'est passé.
 */

/** Ce qu'un dépôt apporte : nom, type déclaré et poids. */
export interface FichierDepose {
  nomFichier: string;
  mimeType: string;
  tailleOctets: number;
}

/** Dimensions décodées d'une image, ou `null` si le navigateur ne sait pas. */
export interface DimensionsImage {
  largeur: number;
  hauteur: number;
}

/**
 * Mesure d'un fichier.
 *
 * Injectable : l'environnement de test ne décode aucune image, et un navigateur
 * peut refuser un format qu'il ne sait pas décoder. Un échec n'est jamais un
 * refus — la ligne reste importable, sans dimension.
 */
export type LireDimensions = (fichier: FichierDepose) => Promise<DimensionsImage | null>;

/** Une ligne du tiroir d'import : un fichier, plus ce qu'il faut y écrire. */
export interface LigneImport {
  /** Stable d'un rendu à l'autre, y compris après le retrait d'une autre ligne. */
  cle: string;
  nomFichier: string;
  mimeType: string;
  tailleOctets: number;
  largeur: number | null;
  hauteur: number | null;
  /** Alternative courante : proposée depuis le nom, éditable par l'opérateur. */
  altText: string;
  /** Rangement choisi ; une chaîne vide signifie la racine de la bibliothèque. */
  dossier: string;
  /** Motif d'admission du domaine : `null` si le fichier peut entrer. */
  refus: string | null;
}

/**
 * Prépare chaque fichier déposé, dans l'ordre du dépôt.
 *
 * Un fichier refusé n'est jamais mesuré : décoder une image de 40 Mo pour
 * découvrir ensuite qu'elle est en `.zip` coûte du temps pour rien.
 */
export async function preparerLignes(
  fichiers: readonly FichierDepose[],
  lireDimensions: LireDimensions = async () => null
): Promise<LigneImport[]> {
  return Promise.all(fichiers.map((fichier, rang) => preparer(fichier, rang, lireDimensions)));
}

async function preparer(
  fichier: FichierDepose,
  rang: number,
  lireDimensions: LireDimensions
): Promise<LigneImport> {
  const refus = raisonRefusFichier(fichier);
  // Un document n'a pas de dimension intrinsèque (M3) : le mesurer serait
  // inventer une information que le fichier ne contient pas.
  const mesurable = refus === null && natureDe(fichier.mimeType) === "image";
  const mesures = mesurable ? await lireDimensions(fichier).catch(() => null) : null;

  return {
    cle: `${rang}:${fichier.nomFichier}`,
    nomFichier: fichier.nomFichier,
    mimeType: fichier.mimeType,
    tailleOctets: fichier.tailleOctets,
    largeur: mesures?.largeur ?? null,
    hauteur: mesures?.hauteur ?? null,
    altText: altRequis(fichier.mimeType) ? alternativeProposee(fichier.nomFichier) : "",
    dossier: "",
    refus,
  };
}

/**
 * Alternative proposée depuis le nom du fichier.
 *
 * C'est une **proposition** : le nom d'un fichier est une description
 * approchée, que l'opérateur corrige. Aucun mot n'est inventé à partir d'une
 * convention (« image1 » ne devient pas « Image 1 »), et une image sans nom
 * exploitable est laissée vide plutôt que remplie d'un texte qui mentirait.
 */
export function alternativeProposee(nomFichier: string): string {
  const nom = nomFichier.trim();
  // Un point en tête marque un fichier caché, pas une extension : `.webp` n'a
  // pas de nom à proposer, et son nom ne serait pas « Webp ».
  if (nom.startsWith(".")) {
    return "";
  }
  const extension = extensionDe(nom);
  const sansExtension = extension === null ? nom : nom.slice(0, -(extension.length + 1));
  const mots = sansExtension.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  if (mots.length === 0) {
    return "";
  }
  return mots.charAt(0).toLocaleUpperCase("fr") + mots.slice(1);
}

/**
 * Motif qui interdit d'importer la ligne, ou `null` si elle est prête.
 *
 * Les refus viennent tous du domaine — une règle écrite deux fois diverge. Un
 * fichier inadmissible ne se corrige pas en saisissant : il se retire.
 */
export function bloque(ligne: LigneImport): string | null {
  if (ligne.refus !== null) {
    return ligne.refus;
  }
  const refusAlt = raisonRefusAlt(ligne.mimeType, ligne.altText);
  if (refusAlt !== null) {
    return refusAlt;
  }
  if (ligne.dossier.trim().length === 0) {
    return null;
  }
  return dossierValide(ligne.dossier) ? null : DOSSIER_INVALIDE;
}

/**
 * Ligne prête → saisie d'import, ou `null` si le fichier ne peut pas entrer.
 *
 * Le dossier est normalisé (une chaîne vide devient la racine, un nom rangé se
 * dote de son trim) et l'alternative vide devient `null` : c'est l'absence
 * d'alternative, pas une chaîne de deux espaces.
 *
 * Un format non autorisé rend `null` sans exception — la saisie du dépôt ne
 * connaît que les formats administrables, et inventer un type de remplacement
 * ferait entrer un fichier que personne n'a accepté. Ces lignes sont bloquées
 * par `bloque` avant toute soumission ; la fonction reste totale pour qu'aucun
 * appelant ne doive le savoir par cœur.
 */
export function saisieDe(ligne: LigneImport): SaisieImportMedia | null {
  if (!estMimeAutorise(ligne.mimeType)) {
    return null;
  }

  const altText = ligne.altText.trim();
  const dossier = ligne.dossier.trim();

  return {
    nomFichier: ligne.nomFichier,
    mimeType: ligne.mimeType,
    tailleOctets: ligne.tailleOctets,
    largeur: ligne.largeur,
    hauteur: ligne.hauteur,
    altText: altText.length === 0 ? null : altText,
    dossier: dossier.length === 0 ? null : dossier,
  };
}

/** Une image exige-t-elle une alternative ? Une seule règle, celle du domaine. */
function altRequis(mimeType: string): boolean {
  return raisonRefusAlt(mimeType, "") !== null;
}
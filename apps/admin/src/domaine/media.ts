import { VALEUR_ABSENTE } from "@/lib/formatage";

import { normaliserComparaison } from "./texte";

import type { FiltresMedias, MediaAsset, SaisieEditionMedia } from "@/schemas/media";

/**
 * Règles métier de la médiathèque (cahier §7 et §19).
 *
 * Ce module ne connaît ni React ni le transport : il répond à trois questions
 * — ce fichier peut-il entrer, ce média peut-il sortir, quels actifs la grille
 * montre-t-elle — et il doit y répondre pareil pour l'écran, pour le dépôt
 * mock et, demain, pour le service API. Une règle écrite deux fois finit par
 * diverger ; ici il n'y en a qu'une.
 */

/* ------------------------------------------------------------------ */
/* Formats admis                                                       */
/* ------------------------------------------------------------------ */

/** Images administrables : les formats que le site public sait servir. */
export const MIMES_IMAGES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
] as const;

/** Documents administrables : le PDF, seul format de document du cahier §7. */
export const MIMES_DOCUMENTS = ["application/pdf"] as const;

export const MIMES_AUTORISES = [...MIMES_IMAGES, ...MIMES_DOCUMENTS] as const;

export type MimeMedia = (typeof MIMES_AUTORISES)[number];

/** Nature d'un actif : elle décide de tout le reste (poids, alternative, aperçu). */
export type NatureMedia = "image" | "document";

/** Limites du cahier §7 : 10 Mo pour une image, 25 Mo pour un document. */
export const TAILLE_MAX_IMAGE = 10 * 1024 * 1024;
export const TAILLE_MAX_DOCUMENT = 25 * 1024 * 1024;

const OCTETS_PAR_UNITE = 1024;

/** Étiquettes telles qu'un opérateur les reconnaît dans un gestionnaire de fichiers. */
const ETIQUETTES_FORMAT: Record<string, string> = {
  "image/jpeg": "JPEG",
  "image/png": "PNG",
  "image/webp": "WebP",
  "image/avif": "AVIF",
  "image/svg+xml": "SVG",
  "application/pdf": "PDF",
};

/** Extensions attendues par format : une seule orthographe par type de fichier. */
const EXTENSIONS_PAR_MIME: Record<string, readonly string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/avif": ["avif"],
  "image/svg+xml": ["svg"],
  "application/pdf": ["pdf"],
};

export function estMimeAutorise(valeur: string): valeur is MimeMedia {
  return (MIMES_AUTORISES as readonly string[]).includes(valeur);
}

/** Nature d'un type MIME, ou `null` s'il n'est pas administrable. */
export function natureDe(mimeType: string): NatureMedia | null {
  if ((MIMES_IMAGES as readonly string[]).includes(mimeType)) {
    return "image";
  }
  if ((MIMES_DOCUMENTS as readonly string[]).includes(mimeType)) {
    return "document";
  }
  return null;
}

export function etiquetteFormat(mimeType: string): string {
  return ETIQUETTES_FORMAT[mimeType] ?? "Fichier";
}

export function extensionsDe(mimeType: string): readonly string[] {
  return EXTENSIONS_PAR_MIME[mimeType] ?? [];
}

export function tailleMaxPour(mimeType: string): number | null {
  switch (natureDe(mimeType)) {
    case "image":
      return TAILLE_MAX_IMAGE;
    case "document":
      return TAILLE_MAX_DOCUMENT;
    default:
      return null;
  }
}

/**
 * Alternative indispensable ?
 *
 * Une image informative sans texte alternatif est inutilisable par un lecteur
 * d'écran : c'est un défaut d'accessibilité, pas une préférence d'équipe. Un
 * document, lui, se nomme par son titre de fichier et son format.
 */
export function altRequis(mimeType: string): boolean {
  return natureDe(mimeType) === "image";
}

/* ------------------------------------------------------------------ */
/* Images utilisables dans une composition éditoriale                  */
/* ------------------------------------------------------------------ */

/**
 * Faits minimaux d'un média pour décider s'il peut illustrer une page.
 *
 * La couverture d'un contenu et les images d'un projet de portfolio posent la
 * même question — est-ce une image, est-elle prête, n'est-elle pas archivée ?
 * La règle est écrite ici une fois ; chaque domaine ne garde que le vocabulaire
 * de son écran.
 */
export interface CibleImage {
  mimeType: string;
  statut: string;
}

export type UsageImage = "couverture" | "galerie";

/** Motif de refus d'une image, ou `null` si elle est utilisable. */
export function raisonRefusImage(media: CibleImage, usage: UsageImage): string | null {
  if (media.statut === "ARCHIVED") {
    return usage === "couverture"
      ? "Ce média est archivé : il ne peut plus servir de couverture."
      : "Ce média est archivé : il ne peut plus être ajouté à une galerie.";
  }
  if (media.statut !== "READY") {
    return "Ce média n'est pas encore prêt : attendez la fin de son traitement.";
  }
  if (!media.mimeType.startsWith("image/")) {
    return usage === "couverture"
      ? "Une couverture doit être une image : choisissez une image de la médiathèque."
      : "Une galerie ne peut contenir que des images : choisissez une image de la médiathèque.";
  }
  return null;
}

/** Cible d'un document livrable — le fichier complet d'un plan (§20). */
export interface CibleDocument {
  mimeType: string;
  statut: string;
}

/**
 * Motif de refus d'un document, ou `null` s'il est utilisable.
 *
 * Le miroir exact de `raisonRefusImage` : le fichier complet d'un plan est un
 * PDF livré après paiement, jamais une image. La règle vit ici pour que le
 * magasin des plans et le futur service répondent la même phrase.
 */
export function raisonRefusDocument(media: CibleDocument): string | null {
  if (media.statut === "ARCHIVED") {
    return "Ce média est archivé : il ne peut plus servir de fichier complet.";
  }
  if (media.statut !== "READY") {
    return "Ce média n'est pas encore prêt : attendez la fin de son traitement.";
  }
  if (natureDe(media.mimeType) !== "document") {
    return "Un fichier complet doit être un document : choisissez un PDF de la médiathèque.";
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Admission d'un fichier                                              */
/* ------------------------------------------------------------------ */

export interface FichierSoumis {
  nomFichier: string;
  mimeType: string;
  tailleOctets: number;
}

/**
 * Motif de refus d'un fichier déposé, ou `null` s'il est admis.
 *
 * Le motif est écrit pour l'opérateur : il nomme le format, le poids réel et
 * la limite dépassée, parce que « fichier invalide » ne se corrige pas.
 */
export function raisonRefusFichier(fichier: FichierSoumis): string | null {
  const nom = fichier.nomFichier.trim();
  if (nom.length === 0) {
    return "Nom de fichier absent : le format ne peut pas être vérifié.";
  }

  if (fichier.mimeType.trim().length === 0) {
    return "Format indéterminé : ce fichier n'annonce aucun type reconnu.";
  }

  const nature = natureDe(fichier.mimeType);
  if (nature === null) {
    return (
      `Format non pris en charge : « ${fichier.mimeType} » n'est ni une image ` +
      "(JPEG, PNG, WebP, AVIF, SVG) ni un document PDF."
    );
  }

  if (fichier.tailleOctets <= 0) {
    return "Fichier vide : il n'y a rien à importer.";
  }

  const extension = extensionDe(nom);
  const attendues = extensionsDe(fichier.mimeType);
  if (extension && attendues.length > 0 && !attendues.includes(extension)) {
    return (
      `L'extension « .${extension} » ne correspond pas au format réel ` +
      `« ${etiquetteFormat(fichier.mimeType)} » : renommez le fichier ou convertissez-le.`
    );
  }

  const maximum = tailleMaxPour(fichier.mimeType);
  if (maximum !== null && fichier.tailleOctets > maximum) {
    return (
      `Fichier trop lourd pour ${nature === "image" ? "une image" : "un document"} : ` +
      `${formatOctets(maximum)} au maximum, ${formatOctets(fichier.tailleOctets)} déposés.`
    );
  }

  return null;
}

/** Motif de refus d'un texte alternatif, ou `null` s'il convient. */
export function raisonRefusAlt(mimeType: string, altText: string | null): string | null {
  if (!altRequis(mimeType)) {
    return null;
  }
  if (altText === null || altText.trim().length === 0) {
    return "Texte alternatif requis : décrivez ce que montre l'image pour un lecteur d'écran.";
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Sortie d'un média                                                   */
/* ------------------------------------------------------------------ */

export interface CibleArchivage {
  nbUtilisations: number;
  supprimeLe: string | null;
}

/**
 * Motif de refus d'un archivage, ou `null` si l'archivage est possible.
 *
 * La suppression est refusée tant que le média sert ailleurs : le back-office
 * doit savoir où un fichier est utilisé avant de le retirer (§38), et un refus
 * sans nombre ne se vérifie pas.
 */
export function raisonRefusArchivage(cible: CibleArchivage): string | null {
  if (cible.supprimeLe !== null) {
    return "Ce média est déjà archivé : il est conservé pour consultation, plus pour publication.";
  }
  if (cible.nbUtilisations > 0) {
    const elements = cible.nbUtilisations > 1 ? "éléments" : "élément";
    return (
      `Ce média est utilisé par ${cible.nbUtilisations} ${elements} : ` +
      "le retirer casserait leur affichage. Détachez-le d'abord."
    );
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Nom de fichier                                                      */
/* ------------------------------------------------------------------ */

/** Extension d'un nom de fichier, en minuscules, ou `null` s'il n'en porte pas. */
export function extensionDe(nomFichier: string): string | null {
  const nom = nomFichier.trim();
  const point = nom.lastIndexOf(".");
  // Un point en tête (`.gitignore`) marque un fichier caché, pas une extension.
  if (point <= 0 || point === nom.length - 1) {
    return null;
  }
  return nom.slice(point + 1).toLocaleLowerCase("fr");
}

/**
 * Clé de stockage d'un actif, dans son dossier ou à la racine de la bibliothèque.
 *
 * Une seule convention pour tout le back-office : les fixtures de démonstration,
 * le magasin d'import et, demain, le service de stockage la dérivent d'ici. Le
 * suffixe de désambiguïsation se pose **avant** l'extension (`croquis-2.svg`) :
 * un `croquis.svg-2` ne serait plus reconnu comme une image par le serveur qui
 * sert le fichier. L'orthographe du nom est conservée telle que déposée.
 */
export function cleStockage(dossier: string | null, nomFichier: string, suffixe = ""): string {
  const nom = nomFichier.trim();
  const extension = extensionDe(nom);
  const point = extension === null ? nom.length : nom.length - extension.length - 1;
  const finale = `${nom.slice(0, point)}${suffixe}${nom.slice(point)}`;
  return dossier === null ? `medias/${finale}` : `medias/${dossier}/${finale}`;
}

/* ------------------------------------------------------------------ */
/* Mesures et affichage                                                */
/* ------------------------------------------------------------------ */

/**
 * Longueurs maximales des métadonnées éditoriales.
 *
 * Déclarées ici et reprises par les schémas : une longueur écrite deux fois
 * finit par diverger, et l'opérateur verrait le formulaire accepter ce que le
 * service refuse — ou l'inverse.
 */
export const LONGUEUR_TITRE_MAX = 150;
export const LONGUEUR_ALT_MAX = 250;
export const LONGUEUR_LEGENDE_MAX = 300;
export const LONGUEUR_DOSSIER_MAX = 40;

/**
 * Convention de rangement : minuscules, chiffres, tirets, underscores et barres
 * obliques. Une seule orthographe, sinon « Atelier » et « atelier » finissent
 * par former deux dossiers qui divisent la bibliothèque sans raison.
 */
export const MOTIF_DOSSIER = /^[a-z0-9]+(?:[-_/][a-z0-9]+)*$/;

export const DOSSIER_INVALIDE =
  "Dossier invalide : minuscules, chiffres, tirets, underscores et barres obliques uniquement";

/** Le dossier est-il rangable dans la bibliothèque ? */
export function dossierValide(dossier: string): boolean {
  return dossier.trim().length > 0 && dossier.trim().length <= LONGUEUR_DOSSIER_MAX &&
    MOTIF_DOSSIER.test(dossier.trim());
}

/**
 * Champs éditables d'un média, dans l'ordre où le formulaire les présente.
 *
 * Cet ordre est celui des raisons rendues : quand plusieurs champs sont
 * fautifs, on explique d'abord celui que l'opérateur rencontre en premier.
 */
export const CHAMPS_EDITION = ["titre", "altText", "legende", "dossier", "pointFocal"] as const;

export type ChampEdition = (typeof CHAMPS_EDITION)[number];

/** Motifs de point focal, écrits une fois pour le domaine et le formulaire. */
export const POINT_FOCAL_AXES = "Le point focal se pose sur les deux axes, ou sur aucun.";

export const POINT_FOCAL_HORS_BORNES =
  "Le point focal doit rester entre 0 et 1 (soit 0 % et 100 %).";

/**
 * Erreurs d'édition, champ par champ.
 *
 * Le formulaire les affiche sous le champ concerné ; le dépôt, lui, a besoin
 * d'une phrase unique pour une réponse d'erreur. Les deux dérivent d'ici : le
 * dépôt sait qu'une image sans alternative est un défaut d'accessibilité, le
 * formulaire sait le dire sous le bon champ, et aucun des deux n'invente sa
 * propre formulation.
 */
export function erreursEdition(
  saisie: SaisieEditionMedia,
  mimeType: string
): Partial<Record<ChampEdition, string>> {
  const erreurs: Partial<Record<ChampEdition, string>> = {};

  if (saisie.titre !== null) {
    if (saisie.titre.trim().length === 0) {
      erreurs.titre = "Le titre est vide : écrivez un titre, ou effacez-le.";
    } else if (saisie.titre.length > LONGUEUR_TITRE_MAX) {
      erreurs.titre = `Le titre ne peut pas dépasser ${LONGUEUR_TITRE_MAX} caractères.`;
    }
  }

  const refusAlt = raisonRefusAlt(mimeType, saisie.altText);
  if (refusAlt !== null) {
    erreurs.altText = refusAlt;
  } else if ((saisie.altText ?? "").length > LONGUEUR_ALT_MAX) {
    erreurs.altText = `Le texte alternatif ne peut pas dépasser ${LONGUEUR_ALT_MAX} caractères.`;
  }

  if (saisie.legende !== null) {
    if (saisie.legende.trim().length === 0) {
      erreurs.legende = "La légende est vide : écrivez une légende, ou effacez-la.";
    } else if (saisie.legende.length > LONGUEUR_LEGENDE_MAX) {
      erreurs.legende = `La légende ne peut pas dépasser ${LONGUEUR_LEGENDE_MAX} caractères.`;
    }
  }

  if (saisie.dossier !== null && !dossierValide(saisie.dossier)) {
    erreurs.dossier = DOSSIER_INVALIDE;
  }

  const focal = refusPointFocal(saisie.pointFocalX, saisie.pointFocalY);
  if (focal !== null) {
    erreurs.pointFocal = focal;
  }

  return erreurs;
}

/**
 * Motif de refus d'un point focal, ou `null` s'il est cohérent.
 *
 * Un point focal se pose sur les deux axes ou sur aucun : posé sur un seul, il
 * ne décrit plus ce que le cadrage doit garder visible.
 */
export function refusPointFocal(x: number | null, y: number | null): string | null {
  if ((x === null) !== (y === null)) {
    return POINT_FOCAL_AXES;
  }
  if (x === null || y === null) {
    return null;
  }
  if (!pointFocalValide(x, y)) {
    return POINT_FOCAL_HORS_BORNES;
  }
  return null;
}

const formateurEntier = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const formateurDemi = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

/**
 * Poids lisible.
 *
 * Base 1024, comme un gestionnaire de fichiers, et une seule décimale sous
 * dix unités : au-delà, la précision n'aide plus à décider.
 */
export function formatOctets(octets: number): string {
  if (!Number.isFinite(octets) || octets < 0) {
    return VALEUR_ABSENTE;
  }
  if (octets < OCTETS_PAR_UNITE) {
    return `${formateurEntier.format(octets)} o`;
  }
  const kiloOctets = octets / OCTETS_PAR_UNITE;
  if (kiloOctets < OCTETS_PAR_UNITE) {
    return `${formater(kiloOctets)} Ko`;
  }
  return `${formater(kiloOctets / OCTETS_PAR_UNITE)} Mo`;
}

function formater(valeur: number): string {
  return valeur < 10 ? formateurDemi.format(valeur) : formateurEntier.format(valeur);
}

/** Point focal cohérent : soit absent, soit deux coordonnées normalisées. */
export function pointFocalValide(x: number | null, y: number | null): boolean {
  const coordonneeValide = (valeur: number | null): boolean =>
    valeur !== null && Number.isFinite(valeur) && valeur >= 0 && valeur <= 1;

  if (x === null && y === null) {
    return true;
  }
  return coordonneeValide(x) && coordonneeValide(y);
}

/** Coordonnée normalisée → pourcentage affiché. */
export function formatPointFocal(valeur: number): string {
  return `${formateurEntier.format(valeur * 100)} %`;
}

export function estArchive(media: Pick<MediaAsset, "supprimeLe">): boolean {
  return media.supprimeLe !== null;
}

/**
 * Ordre d'affichage de la grille (M10) : import le plus récent d'abord, nom en
 * départage.
 *
 * Une règle, deux usages : le magasin rend ses actifs dans cet ordre, et
 * l'écran range un lot importé au même endroit — sans quoi le fichier qui vient
 * d'arriver n'apparaîtrait pas où l'opérateur l'attend.
 */
export function trierMedias(medias: readonly MediaAsset[]): MediaAsset[] {
  return [...medias].sort((gauche, droite) => {
    const parDate = droite.creeLe.localeCompare(gauche.creeLe);
    return parDate !== 0 ? parDate : gauche.nomFichier.localeCompare(droite.nomFichier, "fr");
  });
}

export function poidsTotal(medias: readonly MediaAsset[]): number {
  return medias.reduce((total, media) => total + media.tailleOctets, 0);
}

export function compterParNature(medias: readonly MediaAsset[]): {
  images: number;
  documents: number;
} {
  return medias.reduce(
    (comptes, media) =>
      natureDe(media.mimeType) === "document"
        ? { ...comptes, documents: comptes.documents + 1 }
        : { ...comptes, images: comptes.images + 1 },
    { images: 0, documents: 0 }
  );
}

/** Dossiers réellement présents, triés : la liste des filtres ne s'invente pas. */
export function dossiersPresents(medias: readonly MediaAsset[]): string[] {
  const dossiers = new Set<string>();
  for (const media of medias) {
    if (media.dossier !== null && media.dossier.length > 0) {
      dossiers.add(media.dossier);
    }
  }
  return [...dossiers].sort((gauche, droite) => gauche.localeCompare(droite, "fr"));
}

/* ------------------------------------------------------------------ */
/* Filtrage de la grille                                               */
/* ------------------------------------------------------------------ */

/**
 * Actifs visibles pour les filtres courants.
 *
 * L'ordre reçu est conservé : il vient du service (import le plus récent
 * d'abord) et une grille qui se réordonne à chaque visite oblige l'opérateur
 * à relire toute la page.
 */
export function filtrerMedias(
  medias: readonly MediaAsset[],
  filtres: FiltresMedias
): MediaAsset[] {
  const terme = normaliserComparaison(filtres.recherche.trim());

  return medias.filter((media) => {
    if (!filtres.archives && estArchive(media)) {
      return false;
    }
    if (filtres.nature !== null && natureDe(media.mimeType) !== filtres.nature) {
      return false;
    }
    if (filtres.dossier !== null && media.dossier !== filtres.dossier) {
      return false;
    }
    if (terme.length === 0) {
      return true;
    }
    return [media.nomFichier, media.titre, media.altText, media.legende].some(
      (champ) => champ !== null && normaliserComparaison(champ).includes(terme)
    );
  });
}

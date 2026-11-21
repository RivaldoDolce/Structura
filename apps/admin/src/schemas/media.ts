import { z } from "zod";

import {
  DOSSIER_INVALIDE,
  LONGUEUR_ALT_MAX,
  LONGUEUR_DOSSIER_MAX,
  LONGUEUR_LEGENDE_MAX,
  LONGUEUR_TITRE_MAX,
  MIMES_AUTORISES,
  MOTIF_DOSSIER,
  TAILLE_MAX_DOCUMENT,
  altRequis,
  estMimeAutorise,
  etiquetteFormat,
} from "@/domaine/media";

import { schemaCompteur, schemaDateIso, schemaIdentifiant } from "./base";

/**
 * Frontières de la médiathèque (cahier §7).
 *
 * Un `MediaAsset` est la source canonique d'un fichier administrable :
 * métadonnées, alternative, point focal, état. Les invariants sont portés par
 * le schéma — une image sans alternative, un point focal à moitié posé ou un
 * statut inventé sont refusés ici, donc impossibles à afficher.
 */

export const STATUTS_MEDIA = ["PENDING", "READY", "ARCHIVED"] as const;
export const schemaStatutMedia = z.enum(STATUTS_MEDIA);

/**
 * Dossier de rangement : minuscules, chiffres, tirets, underscores et barres
 * obliques. La convention appartient au domaine (§ `domaine/media.ts`), ce schéma
 * n'en est que la porte d'entrée : le formulaire et le dépôt la partagent.
 */
export const schemaDossier = z
  .string()
  .trim()
  .min(1, "Dossier vide")
  .max(LONGUEUR_DOSSIER_MAX, "Dossier trop long")
  .regex(MOTIF_DOSSIER, DOSSIER_INVALIDE);

/** Point focal normalisé : `null` (centré) ou un ratio entre 0 et 1. */
const schemaPointFocal = z.number().min(0, "Point focal hors bornes").max(1, "Point focal hors bornes");

const schemaMime = z.string().refine(estMimeAutorise, {
  message: `Format non pris en charge : ${MIMES_AUTORISES.map(etiquetteFormat).join(", ")} uniquement`,
});

/** Dimensions réelles d'une image : les deux, ou aucune (document). */
const schemaDimensions = {
  largeur: z.number().int().positive().nullable(),
  hauteur: z.number().int().positive().nullable(),
};

export const schemaMediaAsset = z
  .object({
    id: schemaIdentifiant,
    storageKey: z.string().min(1, "Clé de stockage requise").max(400),
    publicUrl: z.string().min(1).nullable(),
    nomFichier: z.string().min(1, "Nom de fichier requis").max(200),
    mimeType: schemaMime,
    tailleOctets: z.number().int().min(0).max(TAILLE_MAX_DOCUMENT),
    ...schemaDimensions,
    altText: z.string().nullable(),
    titre: z.string().nullable(),
    legende: z.string().nullable(),
    dossier: schemaDossier.nullable(),
    pointFocalX: schemaPointFocal.nullable(),
    pointFocalY: schemaPointFocal.nullable(),
    statut: schemaStatutMedia,
    /** Nombre d'usages connus : la seule raison valable de refuser un retrait. */
    nbUtilisations: schemaCompteur,
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
    supprimeLe: schemaDateIso.nullable(),
  })
  .superRefine((media, contexte) => {
    if (altRequis(media.mimeType) && (media.altText ?? "").trim().length === 0) {
      contexte.addIssue({
        code: "custom",
        message: "Une image sans texte alternatif n'est pas publiable.",
        path: ["altText"],
      });
    }
    if ((media.pointFocalX === null) !== (media.pointFocalY === null)) {
      contexte.addIssue({
        code: "custom",
        message: "Le point focal se pose sur les deux axes, ou sur aucun.",
        path: ["pointFocalY"],
      });
    }
    if ((media.largeur === null) !== (media.hauteur === null)) {
      contexte.addIssue({
        code: "custom",
        message: "Une dimension s'accompagne toujours de l'autre.",
        path: ["hauteur"],
      });
    }
  });

export type MediaAsset = z.infer<typeof schemaMediaAsset>;

/**
 * Saisie d'import : les métadonnées lues sur le fichier déposé.
 *
 * Aucun `publicUrl` ni `storageKey` : l'emplacement de stockage est une
 * décision du service, pas une donnée que le navigateur propose.
 */
export const schemaSaisieImportMedia = z
  .object({
    nomFichier: z.string().trim().min(1, "Nom de fichier requis").max(200, "Nom trop long"),
    mimeType: schemaMime,
    tailleOctets: z.number().int().positive("Fichier vide"),
    ...schemaDimensions,
    altText: z.string().trim().min(1, "Texte alternatif vide").max(250, "Alternative trop longue").nullable(),
    dossier: schemaDossier.nullable(),
  })
  .superRefine((saisie, contexte) => {
    if (altRequis(saisie.mimeType) && saisie.altText === null) {
      contexte.addIssue({
        code: "custom",
        message: "Texte alternatif requis pour une image",
        path: ["altText"],
      });
    }
    if ((saisie.largeur === null) !== (saisie.hauteur === null)) {
      contexte.addIssue({
        code: "custom",
        message: "Une dimension s'accompagne toujours de l'autre",
        path: ["hauteur"],
      });
    }
  });

export type SaisieImportMedia = z.infer<typeof schemaSaisieImportMedia>;

/**
 * Saisie d'édition : métadonnées éditoriales et cadrage.
 *
 * Ni le fichier, ni le poids, ni les dimensions ne sont modifiables : ce sont
 * des faits mesurés sur le fichier, pas des champs de formulaire.
 */
export const schemaSaisieEditionMedia = z
  .object({
    titre: z.string().trim().min(1, "Titre vide").max(LONGUEUR_TITRE_MAX, "Titre trop long").nullable(),
    altText: z
      .string()
      .trim()
      .min(1, "Texte alternatif vide")
      .max(LONGUEUR_ALT_MAX, "Alternative trop longue")
      .nullable(),
    legende: z
      .string()
      .trim()
      .min(1, "Légende vide")
      .max(LONGUEUR_LEGENDE_MAX, "Légende trop longue")
      .nullable(),
    dossier: schemaDossier.nullable(),
    pointFocalX: schemaPointFocal.nullable(),
    pointFocalY: schemaPointFocal.nullable(),
  })
  .superRefine((saisie, contexte) => {
    if ((saisie.pointFocalX === null) !== (saisie.pointFocalY === null)) {
      contexte.addIssue({
        code: "custom",
        message: "Le point focal se pose sur les deux axes, ou sur aucun",
        path: ["pointFocalY"],
      });
    }
  });

export type SaisieEditionMedia = z.infer<typeof schemaSaisieEditionMedia>;

/**
 * Filtres de la grille.
 *
 * Ils vivent dans l'URL pour être partageables : un filtre qu'on ne peut pas
 * transmettre oblige à rejouer la même sélection à chaque visite.
 */
export const schemaFiltresMedias = z.object({
  recherche: z.string().max(120, "Recherche trop longue"),
  nature: z.enum(["image", "document"]).nullable(),
  dossier: schemaDossier.nullable(),
  archives: z.boolean(),
});

export type FiltresMedias = z.infer<typeof schemaFiltresMedias>;

export const FILTRES_VIDES: FiltresMedias = {
  recherche: "",
  nature: null,
  dossier: null,
  archives: false,
};

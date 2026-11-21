import { z } from "zod";

import {
  ANNEE_MAX,
  ANNEE_MIN,
  CONTENUS_ASSOCIES_MAX,
  GALERIE_MAX,
  LONGUEUR_DESCRIPTION_PROJET_MAX,
  LONGUEUR_LOCALISATION_MAX,
  LONGUEUR_RESUME_PROJET_MAX,
  LONGUEUR_SLUG_PROJET_MAX,
  LONGUEUR_SURFACE_MAX,
  LONGUEUR_TITRE_PROJET_MAX,
} from "@/domaine/portfolio";

import {
  schemaDateIso,
  schemaIdentifiant,
  schemaSlug,
  schemaStatutPublication,
  schemaTexteOptionnel,
} from "./base";

/**
 * Frontières du portfolio (cahier §10.1 et §23).
 *
 * Le DTO est une projection du modèle : il porte les champs scalaires et les
 * deux relations que l'écran lit réellement. `metadata` reste dehors tant
 * qu'aucun schéma typé ne le borne, et `creeParId` n'existe pas dans le guide.
 *
 * Une seule saisie sert à la création et à l'édition : le portfolio n'a pas de
 * champ immuable comparable au `type` d'un contenu. Le statut et les dates sont
 * ajoutés par le DTO, jamais acceptés depuis le formulaire.
 */

const champsProjet = {
  titre: z
    .string()
    .trim()
    .min(1, "Titre requis")
    .max(LONGUEUR_TITRE_PROJET_MAX, "Titre trop long"),
  slug: schemaSlug.max(LONGUEUR_SLUG_PROJET_MAX, "Slug trop long"),
  resume: z
    .string()
    .trim()
    .min(1, "Résumé requis")
    .max(LONGUEUR_RESUME_PROJET_MAX, "Résumé trop long"),
  description: schemaTexteOptionnel(LONGUEUR_DESCRIPTION_PROJET_MAX, "Description"),
  localisation: z
    .string()
    .trim()
    .min(1, "Localisation requise")
    .max(LONGUEUR_LOCALISATION_MAX, "Localisation trop longue"),
  annee: z
    .number()
    .int("Année entière requise")
    .min(ANNEE_MIN, `Année antérieure à ${ANNEE_MIN}`)
    .max(ANNEE_MAX, `Année postérieure à ${ANNEE_MAX}`)
    .nullable(),
  surface: schemaTexteOptionnel(LONGUEUR_SURFACE_MAX, "Surface"),
  sectionId: schemaIdentifiant,
  categorieId: schemaIdentifiant.nullable(),
  couvertureMediaId: schemaIdentifiant.nullable(),
  galerie: z
    .array(schemaIdentifiant)
    .max(GALERIE_MAX, `Galerie limitée à ${GALERIE_MAX} images`),
  contenusAssocies: z
    .array(schemaIdentifiant)
    .max(CONTENUS_ASSOCIES_MAX, `Contenus associés limités à ${CONTENUS_ASSOCIES_MAX}`),
};

interface CoherenceProjet {
  couvertureMediaId: string | null;
  galerie: readonly string[];
  contenusAssocies: readonly string[];
}

/** Doublons et collision couverture/galerie : deux défauts de composition. */
function verifierCoherenceProjet(projet: CoherenceProjet, ctx: z.RefinementCtx): void {
  if (new Set(projet.galerie).size !== projet.galerie.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["galerie"],
      message: "Une image ne peut pas figurer plusieurs fois dans la galerie.",
    });
  }

  if (projet.couvertureMediaId !== null && projet.galerie.includes(projet.couvertureMediaId)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["galerie"],
      message: "La couverture ne peut pas figurer aussi dans la galerie.",
    });
  }

  if (new Set(projet.contenusAssocies).size !== projet.contenusAssocies.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["contenusAssocies"],
      message: "Un contenu ne peut pas être associé plusieurs fois.",
    });
  }
}

export const schemaSaisieProjetPortfolio = z
  .object(champsProjet)
  .superRefine(verifierCoherenceProjet);

export type SaisieProjetPortfolio = z.infer<typeof schemaSaisieProjetPortfolio>;

export const schemaProjetPortfolio = z
  .object({
    id: schemaIdentifiant,
    ...champsProjet,
    statut: schemaStatutPublication,
    publieLe: schemaDateIso.nullable(),
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
    supprimeLe: schemaDateIso.nullable(),
  })
  .superRefine((projet, ctx) => {
    verifierCoherenceProjet(projet, ctx);

    if ((projet.statut === "PUBLIE") !== (projet.publieLe !== null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["publieLe"],
        message:
          "Un projet publié porte une date de publication ; un autre statut n'en porte pas.",
      });
    }

    if ((projet.statut === "ARCHIVE") !== (projet.supprimeLe !== null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["supprimeLe"],
        message:
          "Un projet archivé porte une date d'archivage ; un autre statut n'en porte pas.",
      });
    }

    if (projet.statut === "PUBLIE" && projet.couvertureMediaId === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["couvertureMediaId"],
        message: "Un projet publié doit avoir une couverture.",
      });
    }
  });

export type ProjetPortfolio = z.infer<typeof schemaProjetPortfolio>;

export const schemaFiltresProjets = z.object({
  recherche: z.string().max(120),
  section: schemaIdentifiant.nullable(),
  categorie: schemaIdentifiant.nullable(),
  statut: schemaStatutPublication.nullable(),
});

export type FiltresProjets = z.infer<typeof schemaFiltresProjets>;

export const FILTRES_PROJETS_VIDES: FiltresProjets = {
  recherche: "",
  section: null,
  categorie: null,
  statut: null,
};

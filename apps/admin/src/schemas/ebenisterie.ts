import { z } from "zod";

import {
  CARACTERISTIQUES_MAX,
  DIMENSION_CM_MAX,
  GALERIE_MAX,
  LONGUEUR_DESCRIPTION_PRODUIT_MAX,
  LONGUEUR_NOM_PRODUIT_MAX,
  LONGUEUR_OPTION_MAX,
  LONGUEUR_REFERENCE_PRODUIT_MAX,
  LONGUEUR_REFERENCE_PRODUIT_MIN,
  PRIX_FCFA_MAX,
  ESSENCES_BOIS,
} from "@/domaine/ebenisterie";
import { sansAccents } from "@/domaine/texte";

import {
  schemaCompteur,
  schemaDateIso,
  schemaIdentifiant,
  schemaStatutPublication,
  schemaTexteOptionnel,
} from "./base";

/**
 * Frontières de l'ébénisterie (cahier §21).
 *
 * Le DTO projette `ProduitEbenisterie` : champs scalaires, dimensions lues en
 * trois mesures entières (le `Json?` de la base sera structuré par le service),
 * et les relations média que l'écran lit réellement. `nbVentes` appartient au
 * domaine commerce : il voyage dans le DTO, jamais dans une saisie.
 *
 * Deux saisies, comme pour les plans : la création porte la référence, l'édition
 * non. Le type lui-même interdit de changer l'identité d'un produit vendu.
 */

const schemaEssence = z.enum(ESSENCES_BOIS);

const schemaReference = z
  .string()
  .min(LONGUEUR_REFERENCE_PRODUIT_MIN, "Référence trop courte")
  .max(LONGUEUR_REFERENCE_PRODUIT_MAX, "Référence trop longue")
  .regex(
    /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/,
    "Référence invalide : majuscules, chiffres et tirets simples uniquement"
  );

/** Dimension facultative : absente (`null`) ou entière positive bornée. */
const schemaDimensionCm = z
  .number()
  .int("Dimension entière requise")
  .min(0, "Dimension négative interdite")
  .max(DIMENSION_CM_MAX, "Dimension au-delà du plausible")
  .nullable();

const champsProduit = {
  nom: z
    .string()
    .trim()
    .min(1, "Nom requis")
    .max(LONGUEUR_NOM_PRODUIT_MAX, "Nom trop long"),
  essenceBois: schemaEssence,
  prixFcfa: z
    .number()
    .int("Prix entier requis")
    .min(0, "Prix négatif interdit")
    .max(PRIX_FCFA_MAX, "Prix au-delà du plafond"),
  longueurCm: schemaDimensionCm,
  largeurCm: schemaDimensionCm,
  hauteurCm: schemaDimensionCm,
  description: schemaTexteOptionnel(LONGUEUR_DESCRIPTION_PRODUIT_MAX, "Description"),
  options: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Option vide")
        .max(LONGUEUR_OPTION_MAX, "Option trop longue")
    )
    .max(CARACTERISTIQUES_MAX, `Options limitées à ${CARACTERISTIQUES_MAX}`),
  couvertureMediaId: schemaIdentifiant.nullable(),
  galerie: z
    .array(schemaIdentifiant)
    .max(GALERIE_MAX, `Galerie limitée à ${GALERIE_MAX} images`),
};

interface CoherenceProduit {
  couvertureMediaId: string | null;
  galerie: readonly string[];
  options: readonly string[];
}

/** Doublons et collision couverture/galerie : des défauts de composition. */
function verifierCoherenceProduit(produit: CoherenceProduit, ctx: z.RefinementCtx): void {
  if (new Set(produit.galerie).size !== produit.galerie.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["galerie"],
      message: "Une image ne peut pas figurer deux fois dans la galerie.",
    });
  }

  if (produit.couvertureMediaId !== null && produit.galerie.includes(produit.couvertureMediaId)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["galerie"],
      message: "La couverture ne peut pas figurer aussi dans la galerie.",
    });
  }

  const normalisees = produit.options.map((ligne) => sansAccents(ligne).toLowerCase().trim());
  if (new Set(normalisees).size !== normalisees.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["options"],
      message: "Une option ne peut pas figurer deux fois.",
    });
  }
}

/** Saisie d'édition : tout sauf la référence, figée après création. */
export const schemaSaisieProduit = z.object(champsProduit).superRefine(verifierCoherenceProduit);

export type SaisieProduit = z.infer<typeof schemaSaisieProduit>;

/** Saisie de création : la seule qui porte la référence technique. */
export const schemaSaisieCreationProduit = schemaSaisieProduit.extend({
  reference: schemaReference,
});

export type SaisieCreationProduit = z.infer<typeof schemaSaisieCreationProduit>;

export const schemaProduitEbenisterie = z
  .object({
    id: schemaIdentifiant,
    reference: schemaReference,
    ...champsProduit,
    nbVentes: schemaCompteur,
    statut: schemaStatutPublication,
    publieLe: schemaDateIso.nullable(),
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
    supprimeLe: schemaDateIso.nullable(),
  })
  .superRefine((produit, ctx) => {
    verifierCoherenceProduit(produit, ctx);

    if ((produit.statut === "PUBLIE") !== (produit.publieLe !== null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["publieLe"],
        message: "Un produit publié porte une date de publication ; un autre statut n'en porte pas.",
      });
    }

    if ((produit.statut === "ARCHIVE") !== (produit.supprimeLe !== null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["supprimeLe"],
        message: "Un produit archivé porte une date d'archivage ; un autre statut n'en porte pas.",
      });
    }

    if (produit.statut === "PUBLIE" && produit.couvertureMediaId === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["couvertureMediaId"],
        message: "Un produit publié doit avoir une couverture.",
      });
    }
  });

export type ProduitEbenisterie = z.infer<typeof schemaProduitEbenisterie>;

export const schemaFiltresProduits = z.object({
  recherche: z.string().max(120),
  essence: schemaEssence.nullable(),
  statut: schemaStatutPublication.nullable(),
});

export type FiltresProduits = z.infer<typeof schemaFiltresProduits>;

export const FILTRES_PRODUITS_VIDES: FiltresProduits = {
  recherche: "",
  essence: null,
  statut: null,
};

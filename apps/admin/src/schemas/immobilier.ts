import { z } from "zod";

import {
  DOCUMENTS_JURIDIQUES_MAX,
  GALERIE_MAX,
  LONGUEUR_DESCRIPTION_BIEN_MAX,
  LONGUEUR_LOCALISATION_BIEN_MAX,
  LONGUEUR_QUARTIER_BIEN_MAX,
  LONGUEUR_REFERENCE_BIEN_MAX,
  LONGUEUR_REFERENCE_BIEN_MIN,
  LONGUEUR_TITRE_BIEN_MAX,
  NB_CHAMBRES_MAX,
  NB_PIECES_MAX,
  PRIX_FCFA_MAX,
  SURFACE_M2_MAX,
  TYPES_TRANSACTION,
} from "@/domaine/immobilier";

import {
  schemaCompteur,
  schemaDateIso,
  schemaIdentifiant,
  schemaStatutPublication,
  schemaTexteOptionnel,
} from "./base";

/**
 * Frontières de l'immobilier (cahier §22).
 *
 * Le DTO projette `BienImmobilier` : champs scalaires, mesures entières
 * facultatives, et les relations média que l'écran lit réellement (couverture,
 * galerie, documents juridiques). `nbVentes` appartient au domaine commerce :
 * il voyage dans le DTO, jamais dans une saisie.
 *
 * Deux saisies, comme pour les plans et l'ébénisterie : la création porte la
 * référence technique, l'édition non. Le type lui-même interdit de changer
 * l'identité d'un bien sous son adresse publique.
 */

const schemaTypeTransaction = z.enum(TYPES_TRANSACTION);

const schemaReference = z
  .string()
  .min(LONGUEUR_REFERENCE_BIEN_MIN, "Référence trop courte")
  .max(LONGUEUR_REFERENCE_BIEN_MAX, "Référence trop longue")
  .regex(
    /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/,
    "Référence invalide : majuscules, chiffres et tirets simples uniquement"
  );

/** Mesure facultative : absente (`null`) ou entière positive bornée. */
const schemaMesure = (maximum: number) =>
  z
    .number()
    .int("Mesure entière requise")
    .min(0, "Mesure négative interdite")
    .max(maximum, "Mesure au-delà du plafond")
    .nullable();

const champsBien = {
  titre: z
    .string()
    .trim()
    .min(1, "Titre requis")
    .max(LONGUEUR_TITRE_BIEN_MAX, "Titre trop long"),
  typeTransaction: schemaTypeTransaction,
  localisation: z
    .string()
    .trim()
    .min(1, "Localisation requise")
    .max(LONGUEUR_LOCALISATION_BIEN_MAX, "Localisation trop longue"),
  quartier: schemaTexteOptionnel(LONGUEUR_QUARTIER_BIEN_MAX, "Quartier"),
  prixFcfa: z
    .number()
    .int("Prix entier requis")
    .min(0, "Prix négatif interdit")
    .max(PRIX_FCFA_MAX, "Prix au-delà du plafond"),
  surfaceM2: schemaMesure(SURFACE_M2_MAX),
  nbPieces: schemaMesure(NB_PIECES_MAX),
  nbChambres: schemaMesure(NB_CHAMBRES_MAX),
  description: schemaTexteOptionnel(LONGUEUR_DESCRIPTION_BIEN_MAX, "Description"),
  documentsJuridiques: z
    .array(schemaIdentifiant)
    .max(DOCUMENTS_JURIDIQUES_MAX, `Documents juridiques limités à ${DOCUMENTS_JURIDIQUES_MAX}`),
  couvertureMediaId: schemaIdentifiant.nullable(),
  galerie: z
    .array(schemaIdentifiant)
    .max(GALERIE_MAX, `Galerie limitée à ${GALERIE_MAX} images`),
};

interface CoherenceBien {
  couvertureMediaId: string | null;
  galerie: readonly string[];
  documentsJuridiques: readonly string[];
}

/** Doublons et collisions : des défauts de composition détectables tôt. */
function verifierCoherenceBien(bien: CoherenceBien, ctx: z.RefinementCtx): void {
  if (new Set(bien.galerie).size !== bien.galerie.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["galerie"],
      message: "Une image ne peut pas figurer deux fois dans la galerie.",
    });
  }

  if (
    bien.couvertureMediaId !== null &&
    bien.galerie.includes(bien.couvertureMediaId)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["galerie"],
      message: "La couverture ne peut pas figurer aussi dans la galerie.",
    });
  }

  const documentsUniques = new Set(bien.documentsJuridiques);
  if (documentsUniques.size !== bien.documentsJuridiques.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["documentsJuridiques"],
      message: "Un document juridique ne peut pas figurer deux fois.",
    });
  }
}

/** Saisie d'édition : tout sauf la référence, figée après création. */
export const schemaSaisieBien = z.object(champsBien).superRefine(verifierCoherenceBien);

export type SaisieBien = z.infer<typeof schemaSaisieBien>;

/** Saisie de création : la seule qui porte la référence technique. */
export const schemaSaisieCreationBien = schemaSaisieBien.extend({
  reference: schemaReference,
});

export type SaisieCreationBien = z.infer<typeof schemaSaisieCreationBien>;

export const schemaBienImmobilier = z
  .object({
    id: schemaIdentifiant,
    reference: schemaReference,
    ...champsBien,
    nbVentes: schemaCompteur,
    statut: schemaStatutPublication,
    publieLe: schemaDateIso.nullable(),
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
    supprimeLe: schemaDateIso.nullable(),
  })
  .superRefine((bien, ctx) => {
    verifierCoherenceBien(bien, ctx);

    if ((bien.statut === "PUBLIE") !== (bien.publieLe !== null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["publieLe"],
        message:
          "Un bien publié porte une date de publication ; un autre statut n'en porte pas.",
      });
    }

    if ((bien.statut === "ARCHIVE") !== (bien.supprimeLe !== null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["supprimeLe"],
        message:
          "Un bien archivé porte une date d'archivage ; un autre statut n'en porte pas.",
      });
    }

    if (bien.statut === "PUBLIE" && bien.couvertureMediaId === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["couvertureMediaId"],
        message: "Un bien publié doit avoir une couverture.",
      });
    }
  });

export type BienImmobilier = z.infer<typeof schemaBienImmobilier>;

export const schemaFiltresBiens = z.object({
  recherche: z.string().max(120),
  type: schemaTypeTransaction.nullable(),
  statut: schemaStatutPublication.nullable(),
});

export type FiltresBiens = z.infer<typeof schemaFiltresBiens>;

export const FILTRES_BIENS_VIDES: FiltresBiens = {
  recherche: "",
  type: null,
  statut: null,
};

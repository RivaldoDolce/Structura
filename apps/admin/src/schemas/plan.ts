import { z } from "zod";

import {
  CARACTERISTIQUES_MAX,
  GALERIE_MAX,
  LONGUEUR_CARACTERISTIQUE_MAX,
  LONGUEUR_DESCRIPTION_PLAN_MAX,
  LONGUEUR_REFERENCE_PLAN_MAX,
  LONGUEUR_REFERENCE_PLAN_MIN,
  LONGUEUR_TITRE_PLAN_MAX,
  NIVEAUX_MAX,
  PIECES_MAX,
  PRIX_FCFA_MAX,
  SUPERFICIE_M2_MAX,
  TYPES_BATIMENT,
} from "@/domaine/plan";
import { sansAccents } from "@/domaine/texte";

import {
  schemaCompteur,
  schemaDateIso,
  schemaIdentifiant,
  schemaStatutPublication,
  schemaTexteOptionnel,
} from "./base";

/**
 * Frontières du catalogue des plans (cahier §20).
 *
 * Le DTO est une projection du modèle Prisma `Plan` : il porte les champs
 * scalaires et les trois relations média que l'écran lit réellement.
 * `caracteristiques` (colonne `Json?`) est bornée et typée ici — jamais un
 * conteneur libre (§8). Le compteur `nbVentes` appartient au domaine commerce :
 * il voyage dans le DTO, jamais dans une saisie.
 *
 * Deux saisies, comme pour les sections : la création porte la référence
 * technique, l'édition non. Le type lui-même interdit de changer l'identité
 * d'un plan sous son adresse publique.
 */

const schemaTypeBatiment = z.enum(TYPES_BATIMENT);

const schemaReference = z
  .string()
  .min(LONGUEUR_REFERENCE_PLAN_MIN, "Référence trop courte")
  .max(LONGUEUR_REFERENCE_PLAN_MAX, "Référence trop longue")
  .regex(
    /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/,
    "Référence invalide : majuscules, chiffres et tirets simples uniquement"
  );

/** Mesures facultatives : absentes (`null`) ou entières positives bornées. */
const schemaMesure = (maximum: number) =>
  z.number().int("Mesure entière requise").min(0, "Mesure négative interdite").max(maximum).nullable();

const champsPlan = {
  titre: z
    .string()
    .trim()
    .min(1, "Titre requis")
    .max(LONGUEUR_TITRE_PLAN_MAX, "Titre trop long"),
  typeBatiment: schemaTypeBatiment,
  prixFcfa: z
    .number()
    .int("Prix entier requis")
    .min(0, "Prix négatif interdit")
    .max(PRIX_FCFA_MAX, "Prix au-delà du plafond"),
  superficieM2: schemaMesure(SUPERFICIE_M2_MAX),
  nbNiveaux: schemaMesure(NIVEAUX_MAX),
  nbChambres: schemaMesure(PIECES_MAX),
  nbSallesDeBain: schemaMesure(PIECES_MAX),
  description: schemaTexteOptionnel(LONGUEUR_DESCRIPTION_PLAN_MAX, "Description"),
  caracteristiques: z
    .array(z.string().trim().min(1, "Caractéristique vide").max(LONGUEUR_CARACTERISTIQUE_MAX, "Caractéristique trop longue"))
    .max(CARACTERISTIQUES_MAX, `Caractéristiques limitées à ${CARACTERISTIQUES_MAX}`),
  couvertureMediaId: schemaIdentifiant.nullable(),
  fichierMediaId: schemaIdentifiant.nullable(),
  galerie: z
    .array(schemaIdentifiant)
    .max(GALERIE_MAX, `Galerie limitée à ${GALERIE_MAX} images`),
};

interface CoherencePlan {
  couvertureMediaId: string | null;
  galerie: readonly string[];
  caracteristiques: readonly string[];
}

/** Doublons et collisions : trois défauts de composition détectables tôt. */
function verifierCoherencePlan(plan: CoherencePlan, ctx: z.RefinementCtx): void {
  if (new Set(plan.galerie).size !== plan.galerie.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["galerie"],
      message: "Une image ne peut pas figurer deux fois dans la galerie.",
    });
  }

  if (plan.couvertureMediaId !== null && plan.galerie.includes(plan.couvertureMediaId)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["galerie"],
      message: "La couverture ne peut pas figurer aussi dans la galerie.",
    });
  }

  const normalisees = plan.caracteristiques.map((ligne) =>
    sansAccents(ligne).toLowerCase().trim()
  );
  if (new Set(normalisees).size !== normalisees.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["caracteristiques"],
      message: "Une caractéristique ne peut pas figurer deux fois.",
    });
  }
}

/** Saisie d'édition : tout sauf la référence, figée après création. */
export const schemaSaisiePlan = z.object(champsPlan).superRefine(verifierCoherencePlan);

export type SaisiePlan = z.infer<typeof schemaSaisiePlan>;

/** Saisie de création : la seule qui porte la référence technique. */
export const schemaSaisieCreationPlan = schemaSaisiePlan.extend({ reference: schemaReference });

export type SaisieCreationPlan = z.infer<typeof schemaSaisieCreationPlan>;

export const schemaPlan = z
  .object({
    id: schemaIdentifiant,
    reference: schemaReference,
    ...champsPlan,
    nbVentes: schemaCompteur,
    statut: schemaStatutPublication,
    publieLe: schemaDateIso.nullable(),
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
    supprimeLe: schemaDateIso.nullable(),
  })
  .superRefine((plan, ctx) => {
    verifierCoherencePlan(plan, ctx);

    if ((plan.statut === "PUBLIE") !== (plan.publieLe !== null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["publieLe"],
        message: "Un plan publié porte une date de publication ; un autre statut n'en porte pas.",
      });
    }

    if ((plan.statut === "ARCHIVE") !== (plan.supprimeLe !== null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["supprimeLe"],
        message: "Un plan archivé porte une date d'archivage ; un autre statut n'en porte pas.",
      });
    }

    if (plan.statut === "PUBLIE" && plan.couvertureMediaId === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["couvertureMediaId"],
        message: "Un plan publié doit avoir une couverture.",
      });
    }
  });

export type Plan = z.infer<typeof schemaPlan>;

export const schemaFiltresPlans = z.object({
  recherche: z.string().max(120),
  type: schemaTypeBatiment.nullable(),
  statut: schemaStatutPublication.nullable(),
});

export type FiltresPlans = z.infer<typeof schemaFiltresPlans>;

export const FILTRES_PLANS_VIDES: FiltresPlans = {
  recherche: "",
  type: null,
  statut: null,
};

import { z } from "zod";

import {
  LONGUEUR_ACTIVITE_LEAD_MAX,
  LONGUEUR_ASSIGNE_LEAD_MAX,
  LONGUEUR_BESOIN_LEAD_MAX,
  LONGUEUR_EMAIL_LEAD_MAX,
  LONGUEUR_NOM_LEAD_MAX,
  LONGUEUR_REFERENCE_LEAD_MAX,
  LONGUEUR_TELEPHONE_LEAD_MAX,
  LONGUEUR_VILLE_LEAD_MAX,
  SCORE_LEAD_MAX,
  SOURCES_LEAD,
  STATUTS_LEAD,
  TYPES_ACTIVITE_LEAD,
} from "@/domaine/leads";

import { schemaDateIso, schemaIdentifiant } from "./base";

/**
 * Frontières des leads (cahier §24).
 *
 * Le DTO projette `Lead` : champs scalaires, source et statut en énumérations
 * fermées, et les métadonnées de suivi. Le score appartient au domaine : il est
 * calculé à partir de la source et du budget, jamais saisi. Le statut change
 * par une transition explicite (qualifier, démarrer, convertir, perdre), jamais
 * par un formulaire d'édition — c'est pourquoi la saisie ne les porte ni l'un
 * ni l'autre et reste stricte : un champ inconnu est refusé, pas ignoré.
 *
 * L'assignation est également hors saisie : elle relève de `leads.assign` et
 * dispose de son propre geste sur la fiche. Mélanger les deux permissions dans
 * un formulaire rendrait le droit d'assigner impossible à retirer proprement.
 *
 * Deux saisies, comme pour les autres entités : la création porte la référence
 * technique, l'édition non.
 */

const schemaSourceLead = z.enum(SOURCES_LEAD);
export const schemaStatutLead = z.enum(STATUTS_LEAD);
export type StatutLead = z.infer<typeof schemaStatutLead>;
const schemaTypeActivite = z.enum(TYPES_ACTIVITE_LEAD);

const schemaReference = z
  .string()
  .min(2, "Référence trop courte")
  .max(LONGUEUR_REFERENCE_LEAD_MAX, "Référence trop longue")
  .regex(
    /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/,
    "Référence invalide : majuscules, chiffres et tirets simples uniquement"
  );

const schemaNom = z
  .string()
  .trim()
  .min(1, "Nom requis")
  .max(LONGUEUR_NOM_LEAD_MAX, "Nom trop long");

const schemaTelephone = z
  .string()
  .trim()
  .min(1, "Téléphone requis")
  .max(LONGUEUR_TELEPHONE_LEAD_MAX, "Téléphone trop long");

const schemaEmail = z
  .string()
  .trim()
  .email("Email invalide")
  .max(LONGUEUR_EMAIL_LEAD_MAX, "Email trop long");

const schemaVille = z
  .string()
  .trim()
  .min(1, "Ville requise")
  .max(LONGUEUR_VILLE_LEAD_MAX, "Ville trop longue");

const schemaBesoin = z
  .string()
  .trim()
  .min(1, "Besoin requis")
  .max(LONGUEUR_BESOIN_LEAD_MAX, "Besoin trop long");

const schemaAssigne = z
  .string()
  .trim()
  .min(1, "Assigné requis")
  .max(LONGUEUR_ASSIGNE_LEAD_MAX, "Assigné trop long");

/**
 * Champs facultatifs du DTO : présents et `null` quand ils sont vides.
 *
 * Un `null` explicite vaut absence ; un champ omis serait un second langage
 * pour la même idée et obligerait chaque consommateur à traiter les deux.
 */
const champsFacultatifsLead = {
  telephone: schemaTelephone.nullable(),
  email: schemaEmail.nullable(),
  ville: schemaVille.nullable(),
  budget: z
    .number()
    .int("Budget entier requis")
    .min(0, "Budget négatif interdit")
    .nullable(),
  besoin: schemaBesoin.nullable(),
  assigne: schemaAssigne.nullable(),
};

/** Champs éditables par un opérateur. Ni statut, ni score, ni référence. */
const champsSaisieLead = {
  nom: schemaNom,
  source: schemaSourceLead,
  telephone: schemaTelephone.nullable().optional(),
  email: schemaEmail.nullable().optional(),
  ville: schemaVille.nullable().optional(),
  budget: z
    .number()
    .int("Budget entier requis")
    .min(0, "Budget négatif interdit")
    .nullable()
    .optional(),
  besoin: schemaBesoin.nullable().optional(),
  assigne: schemaAssigne.nullable().optional(),
};

/** Saisie d'édition : les champs éditables, rien de plus. */
export const schemaSaisieLead = z.object(champsSaisieLead).strict();

export type SaisieLead = z.infer<typeof schemaSaisieLead>;

/** Saisie de création : la seule qui porte la référence technique. */
export const schemaSaisieCreationLead = schemaSaisieLead.extend({
  reference: schemaReference,
});

export type SaisieCreationLead = z.infer<typeof schemaSaisieCreationLead>;

/** Assignation : un opérateur, ou `null` pour remettre le lead en file. */
export const schemaAssignationLead = schemaAssigne.nullable();

export const schemaLead = z
  .object({
    id: schemaIdentifiant,
    reference: schemaReference,
    nom: schemaNom,
    source: schemaSourceLead,
    ...champsFacultatifsLead,
    statut: schemaStatutLead,
    score: z
      .number()
      .int("Score entier requis")
      .min(0, "Score négatif interdit")
      .max(SCORE_LEAD_MAX, "Score au-delà du plafond"),
    derniereActivite: schemaDateIso.nullable(),
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
  })
  .superRefine((lead, ctx) => {
    if (lead.statut === "CONVERTI" && lead.derniereActivite === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["derniereActivite"],
        message: "Un lead converti porte une date de dernière activité.",
      });
    }
  });

export type Lead = z.infer<typeof schemaLead>;

/* ------------------------------------------------------------------ */
/* Activités                                                          */
/* ------------------------------------------------------------------ */

export const schemaActiviteLead = z.object({
  id: schemaIdentifiant,
  leadId: schemaIdentifiant,
  type: schemaTypeActivite,
  contenu: z
    .string()
    .trim()
    .min(1, "Contenu requis")
    .max(LONGUEUR_ACTIVITE_LEAD_MAX, "Contenu trop long"),
  auteur: z
    .string()
    .trim()
    .min(1, "Auteur requis")
    .max(LONGUEUR_ASSIGNE_LEAD_MAX, "Auteur trop long"),
  creeLe: schemaDateIso,
});

export type ActiviteLead = z.infer<typeof schemaActiviteLead>;

export const schemaSaisieActiviteLead = z
  .object({
    type: schemaTypeActivite,
    contenu: z
      .string()
      .trim()
      .min(1, "Contenu requis")
      .max(LONGUEUR_ACTIVITE_LEAD_MAX, "Contenu trop long"),
    auteur: z
      .string()
      .trim()
      .min(1, "Auteur requis")
      .max(LONGUEUR_ASSIGNE_LEAD_MAX, "Auteur trop long"),
  })
  .strict();

export type SaisieActiviteLead = z.infer<typeof schemaSaisieActiviteLead>;

/* ------------------------------------------------------------------ */
/* Filtres                                                            */
/* ------------------------------------------------------------------ */

export const schemaFiltresLeads = z.object({
  recherche: z.string().max(120),
  source: schemaSourceLead.nullable(),
  statut: schemaStatutLead.nullable(),
});

export type FiltresLeads = z.infer<typeof schemaFiltresLeads>;

export const FILTRES_LEADS_VIDES: FiltresLeads = {
  recherche: "",
  source: null,
  statut: null,
};

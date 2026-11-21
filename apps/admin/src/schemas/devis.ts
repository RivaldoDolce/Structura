import { z } from "zod";

import {
  LONGUEUR_CLIENT_EMAIL_DEVIS_MAX,
  LONGUEUR_CLIENT_NOM_DEVIS_MAX,
  LONGUEUR_CLIENT_TELEPHONE_DEVIS_MAX,
  LONGUEUR_HISTORIQUE_DEVIS_MAX,
  LONGUEUR_NOTES_DEVIS_MAX,
  LONGUEUR_REFERENCE_DEVIS_MAX,
  MONTANT_DEVIS_MAX,
  STATUTS_DEVIS,
  dateJourValide,
} from "@/domaine/devis";

import { schemaDateIso, schemaIdentifiant } from "./base";

/**
 * Frontières des devis (cahier §25).
 *
 * Le DTO projette `Devis` : coordonnées du client, montants, échéance, PDF
 * éventuel, notes et historique. Le statut n'est pas dans la saisie — il se
 * gagne par une transition explicite — et la référence n'appartient qu'à la
 * création, puis reste figée.
 *
 * Un devis accepté porte toujours un montant final : accepter une proposition
 * sans savoir ce qu'elle coûte serait un trou dans la vérité commerciale.
 */
const schemaStatutDevis = z.enum(STATUTS_DEVIS);

const schemaReference = z
  .string()
  .min(2, "Référence trop courte")
  .max(LONGUEUR_REFERENCE_DEVIS_MAX, "Référence trop longue")
  .regex(
    /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/,
    "Référence invalide : majuscules, chiffres et tirets simples uniquement"
  );

const schemaMontant = z
  .number()
  .int("Montant entier requis")
  .min(0, "Montant négatif interdit")
  .max(MONTANT_DEVIS_MAX, "Montant au-delà du plafond");

const schemaDateJour = z
  .string()
  .refine(dateJourValide, { message: "Date d'expiration invalide (AAAA-MM-JJ)" });

/**
 * Champs éditables d'un devis.
 *
 * Les facultats sont présents et `null` quand ils sont vides : un champ omis
 * serait un second langage pour la même absence. `expiration` reste `null`
 * possible — un devis sans échéance est inhabituel mais lisible.
 */
const champsDevis = {
  leadId: schemaIdentifiant.nullable(),
  clientNom: z
    .string()
    .trim()
    .min(1, "Nom du client requis")
    .max(LONGUEUR_CLIENT_NOM_DEVIS_MAX, "Nom du client trop long"),
  clientEmail: z
    .string()
    .trim()
    .email("Email invalide")
    .max(LONGUEUR_CLIENT_EMAIL_DEVIS_MAX, "Email trop long")
    .nullable(),
  clientTelephone: z
    .string()
    .trim()
    .min(1, "Téléphone requis")
    .max(LONGUEUR_CLIENT_TELEPHONE_DEVIS_MAX, "Téléphone trop long")
    .nullable(),
  montantEstime: schemaMontant,
  montantFinal: schemaMontant.nullable(),
  expiration: schemaDateJour.nullable(),
  pdf: schemaIdentifiant.nullable(),
  notes: z
    .string()
    .trim()
    .min(1, "Notes vides")
    .max(LONGUEUR_NOTES_DEVIS_MAX, "Notes trop longues")
    .nullable(),
  historique: z
    .string()
    .trim()
    .min(1, "Historique vide")
    .max(LONGUEUR_HISTORIQUE_DEVIS_MAX, "Historique trop long")
    .nullable(),
} as const;

/** Saisie d'édition : les champs éditables, jamais la référence ni le statut. */
export const schemaSaisieDevis = z.object(champsDevis).strict();

export type SaisieDevis = z.infer<typeof schemaSaisieDevis>;

/** Saisie de création : la seule qui porte la référence technique. */
export const schemaSaisieCreationDevis = z
  .object({ reference: schemaReference, ...champsDevis })
  .strict();

export type SaisieCreationDevis = z.infer<typeof schemaSaisieCreationDevis>;

export const schemaDevis = z
  .object({
    id: schemaIdentifiant,
    reference: schemaReference,
    ...champsDevis,
    statut: schemaStatutDevis,
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
  })
  .superRefine((devis, ctx) => {
    if (devis.statut === "ACCEPTE" && devis.montantFinal === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["montantFinal"],
        message: "Un devis accepté porte un montant final.",
      });
    }
  });

export type Devis = z.infer<typeof schemaDevis>;

export const schemaFiltresDevis = z.object({
  recherche: z.string().max(120),
  statut: schemaStatutDevis.nullable(),
});

export type FiltresDevis = z.infer<typeof schemaFiltresDevis>;

export const FILTRES_DEVIS_VIDES: FiltresDevis = {
  recherche: "",
  statut: null,
};

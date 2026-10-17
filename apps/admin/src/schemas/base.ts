import { z } from "zod";

/**
 * Primitives de validation partagées par tous les domaines admin.
 *
 * Elles vivent à part parce que section, catégorie, contenu et média ont les
 * mêmes besoins — un identifiant, une date, un slug d'URL — et qu'une règle
 * écrite deux fois finit toujours par diverger.
 */

/** Identifiant applicatif : UUID, la seule forme acceptée en entrée. */
export const schemaIdentifiant = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "Identifiant invalide");

/** Date au format ISO 8601 : refusée si le moteur de date ne la comprend pas. */
export const schemaDateIso = z
  .string()
  .refine((valeur) => !Number.isNaN(Date.parse(valeur)), { message: "Date ISO invalide" });

/**
 * Slug d'URL, tel qu'il finit dans une barre d'adresse.
 *
 * Minuscules, sans accent, mots séparés par un tiret simple : une seule
 * convention, donc une seule URL par contenu. Les accents et les majuscules
 * produiraient deux adresses pour la même page — le pire défaut possible
 * pour un contenu public.
 */
export const schemaSlug = z
  .string()
  .min(1, "Slug requis")
  .max(120, "Slug trop long")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug invalide : minuscules, chiffres et tirets simples uniquement"
  );

/** Compteur d'affichage : entier positif, jamais négatif ni fractionnaire. */
export const schemaCompteur = z.number().int().min(0);

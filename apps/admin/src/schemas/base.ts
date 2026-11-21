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

/**
 * Texte facultatif : absent (`null`) ou réellement écrit, jamais vide.
 *
 * Un champ facultatif qui accepte la chaîne vide crée deux façons de dire la
 * même absence ; le formulaire et le service finiraient par en choisir deux.
 * La règle est partagée par les contenus et le portfolio.
 */
export function schemaTexteOptionnel(maximum: number, etiquette: string) {
  return z
    .string()
    .trim()
    .min(1, `${etiquette} vide`)
    .max(maximum, `${etiquette} trop long`)
    .nullable();
}

/**
 * Cycle de publication du cahier §17 — `PROGRAMME` volontairement absent du MVP.
 *
 * Il est partagé par les contenus et les lignes de suivi du tableau de bord :
 * deux énumérations recopiées finiraient par accepter deux vocabulaires pour
 * le même état éditorial.
 */
export const STATUTS_PUBLICATION = ["BROUILLON", "PUBLIE", "ARCHIVE"] as const;

export const schemaStatutPublication = z.enum(STATUTS_PUBLICATION);

export type StatutPublication = z.infer<typeof schemaStatutPublication>;

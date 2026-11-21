import { z } from "zod";

import { schemaCompteur, schemaDateIso, schemaIdentifiant, schemaSlug } from "./base";

/**
 * DTO d'une categorie (cahier §16).
 *
 * Une categorie appartient a une section (`sectionId`) et a un parent
 * optionnel (`parentId`) : racine quand il est `null`, sous-categorie
 * sinon. `profondeur` est portee par la donnee (0, 1, 2) pour que l'ecran
 * n'ait pas a la recalculer a chaque rendu — le magasin la maintient.
 * `supprimeLe` matérialise l'archivage, comme pour les sections.
 */
export const schemaCategorie = z
  .object({
    id: schemaIdentifiant,
    sectionId: schemaIdentifiant,
    parentId: schemaIdentifiant.nullable(),
    profondeur: z.number().int().min(0).max(2),
    nom: z.string().min(1, "Nom requis"),
    slug: schemaSlug,
    description: z.string().max(4000, "Description trop longue").nullable(),
    ordre: schemaCompteur,
    actif: z.boolean(),
    publie: z.boolean(),
    nbContenus: schemaCompteur,
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
    publieLe: schemaDateIso.nullable(),
    supprimeLe: schemaDateIso.nullable(),
  })
  .refine((categorie) => categorie.parentId !== categorie.id, {
    message: "Une catégorie ne peut pas être son propre parent.",
    path: ["parentId"],
  });

export type Categorie = z.infer<typeof schemaCategorie>;

/**
 * Saisie d'une categorie : nom, adresse, description, ordre.
 * Ni `sectionId` ni `parentId` : la place dans l'arbre se decide a la
 * creation (ou par deplacement dedie), jamais au detour d'un formulaire.
 */
export const schemaSaisieCategorie = z.object({
  nom: z.string().trim().min(2, "Nom trop court").max(80, "Nom trop long"),
  slug: schemaSlug,
  description: z
    .string()
    .trim()
    .min(1, "Description vide")
    .max(4000, "Description trop longue")
    .nullable(),
  ordre: schemaCompteur,
});

export type SaisieCategorie = z.infer<typeof schemaSaisieCategorie>;

/** Saisie de creation : la meme, plus la place dans l'arbre. */
export const schemaSaisieCreationCategorie = schemaSaisieCategorie.extend({
  sectionId: schemaIdentifiant,
  parentId: schemaIdentifiant.nullable(),
});

export type SaisieCreationCategorie = z.infer<typeof schemaSaisieCreationCategorie>;

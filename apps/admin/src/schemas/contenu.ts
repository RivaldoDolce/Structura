import { z } from "zod";

import {
  LONGUEUR_CONTENU_MAX,
  LONGUEUR_EXTRAIT_MAX,
  LONGUEUR_SEO_DESCRIPTION_MAX,
  LONGUEUR_SEO_TITRE_MAX,
  LONGUEUR_TITRE_CONTENU_MAX,
  TYPES_CONTENU,
} from "@/domaine/contenu";

import {
  schemaDateIso,
  schemaIdentifiant,
  schemaSlug,
  schemaStatutPublication,
  schemaTexteOptionnel,
} from "./base";

/**
 * Frontières des contenus génériques (cahier §8).
 *
 * Le DTO est une projection du modèle : il porte les champs scalaires que
 * l'écran lit réellement. `metadata` et `creeParId` restent dehors tant qu'un
 * écran ne les consomme pas — le cahier exige un schéma Zod par type avant
 * d'ouvrir `metadata`, et l'auteur n'est affichable qu'avec le module
 * Utilisateurs.
 */

export const schemaTypeContenu = z.enum(TYPES_CONTENU);

/**
 * Champs communs à la lecture et aux deux saisies.
 *
 * Une seule écriture : un champ ajouté au formulaire ne peut pas manquer au
 * DTO, et inversement. Le type et le statut sont ajoutés par le DTO seulement,
 * parce qu'ils ne s'éditent pas.
 */
const champsEditoriaux = {
  sectionId: schemaIdentifiant,
  categorieId: schemaIdentifiant.nullable(),
  titre: z
    .string()
    .trim()
    .min(1, "Titre requis")
    .max(LONGUEUR_TITRE_CONTENU_MAX, "Titre trop long"),
  slug: schemaSlug,
  extrait: schemaTexteOptionnel(LONGUEUR_EXTRAIT_MAX, "Extrait"),
  contenu: schemaTexteOptionnel(LONGUEUR_CONTENU_MAX, "Contenu"),
  couvertureMediaId: schemaIdentifiant.nullable(),
  seoTitre: schemaTexteOptionnel(LONGUEUR_SEO_TITRE_MAX, "Titre de référencement"),
  seoDescription: schemaTexteOptionnel(LONGUEUR_SEO_DESCRIPTION_MAX, "Description de référencement"),
};

export const schemaContenu = z
  .object({
    id: schemaIdentifiant,
    ...champsEditoriaux,
    type: schemaTypeContenu,
    statut: schemaStatutPublication,
    publieLe: schemaDateIso.nullable(),
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
    supprimeLe: schemaDateIso.nullable(),
  })
  .superRefine((contenu, contexte) => {
    // Un statut sans sa date, ou une date sans son statut, décrit un état que
    // l'écran ne saurait pas afficher : on refuse les deux à la frontière.
    if ((contenu.statut === "PUBLIE") !== (contenu.publieLe !== null)) {
      contexte.addIssue({
        code: "custom",
        message: "La date de publication accompagne le statut publié, et seulement lui.",
        path: ["publieLe"],
      });
    }
    if ((contenu.statut === "ARCHIVE") !== (contenu.supprimeLe !== null)) {
      contexte.addIssue({
        code: "custom",
        message: "La date d'archivage accompagne le statut archivé, et seulement lui.",
        path: ["supprimeLe"],
      });
    }
  });

export type Contenu = z.infer<typeof schemaContenu>;

/**
 * Saisie d'édition : le type est absent, il est figé à la création.
 *
 * Il décide de la forme publique et, demain, du schéma de `metadata` : le
 * changer transformerait un article en galerie sans que personne l'ait voulu.
 */
export const schemaSaisieContenu = z.object(champsEditoriaux);

export type SaisieContenu = z.infer<typeof schemaSaisieContenu>;

/** Saisie de création : mêmes champs, plus le type, choisi une seule fois. */
export const schemaSaisieCreationContenu = schemaSaisieContenu.extend({
  type: schemaTypeContenu,
});

export type SaisieCreationContenu = z.infer<typeof schemaSaisieCreationContenu>;

/**
 * Filtres de la liste.
 *
 * Ils vivent dans l'URL pour être partageables : un filtre qu'on ne peut pas
 * transmettre oblige à rejouer la même sélection à chaque visite. La cascade
 * section → catégorie est une règle de lecture d'URL, pas du schéma : le
 * service doit pouvoir filtrer une catégorie sans répéter sa section.
 */
export const schemaFiltresContenus = z.object({
  recherche: z.string().max(120, "Recherche trop longue"),
  section: schemaIdentifiant.nullable(),
  categorie: schemaIdentifiant.nullable(),
  type: schemaTypeContenu.nullable(),
  statut: schemaStatutPublication.nullable(),
});

export type FiltresContenus = z.infer<typeof schemaFiltresContenus>;

export const FILTRES_CONTENUS_VIDES: FiltresContenus = {
  recherche: "",
  section: null,
  categorie: null,
  type: null,
  statut: null,
};

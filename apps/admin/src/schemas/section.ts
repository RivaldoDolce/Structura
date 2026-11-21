import { z } from "zod";

import { schemaCompteur, schemaDateIso, schemaIdentifiant, schemaSlug } from "./base";

/**
 * DTO d'une section métier vu par l'administrateur (cahier §6.1).
 *
 * `code` est l'identité technique stable : il ne suit pas un renommage, et
 * l'interface le verrouille après création. `supprimeLe` matérialise
 * l'archivage — la ligne reste consultable, elle n'est plus publiable.
 *
 * Les compteurs `nbCategories` et `nbContenus` voyagent avec la section parce
 * que le tableau de liste (§15.1) les affiche : les calculer côté client
 * obligerait à charger toutes les catégories et tous les contenus à chaque
 * ouverture d'écran.
 */
export const schemaSectionMetier = z.object({
  id: schemaIdentifiant,
  code: z.string().min(1, "Code technique requis"),
  nom: z.string().min(1, "Nom requis"),
  slug: schemaSlug,
  resume: z.string().min(1).nullable(),
  description: z.string().nullable(),
  ordre: schemaCompteur,
  actif: z.boolean(),
  publie: z.boolean(),
  afficherDansNavigation: z.boolean(),
  nbCategories: schemaCompteur,
  nbContenus: schemaCompteur,
  creeLe: schemaDateIso,
  misAJourLe: schemaDateIso,
  publieLe: schemaDateIso.nullable(),
  supprimeLe: schemaDateIso.nullable(),
});

export type SectionMetier = z.infer<typeof schemaSectionMetier>;

/**
 * Code technique d'une section : majuscules, chiffres et underscores simples.
 *
 * C'est l'identité stable du cahier §6.1 — elle apparaît dans les URL
 * d'administration et dans les données, jamais dans une page publique. Le
 * motif est volontairement strict : un code accentué ou en minuscules
 * produirait deux identités pour la même section selon qui l'a saisie.
 */
const schemaCode = z
  .string()
  .min(2, "Code trop court")
  .max(40, "Code trop long")
  .regex(
    /^[A-Z0-9]+(?:_[A-Z0-9]+)*$/,
    "Code invalide : majuscules, chiffres et underscores simples uniquement"
  );

/**
 * Saisie d'une section : ce que le formulaire envoie au dépôt.
 *
 * Les champs facultatifs sont `null` et non vides : « pas de résumé » est un
 * état, « un résumé vide » est une faute de saisie. Mélanger les deux
 * obligerait chaque lecteur à redécider ce qu'il fait d'une chaîne vide.
 */
export const schemaSaisieSection = z.object({
  nom: z.string().trim().min(2, "Nom trop court").max(80, "Nom trop long"),
  slug: schemaSlug,
  resume: z.string().trim().min(1, "Résumé vide").max(200, "Résumé trop long").nullable(),
  description: z.string().max(4000, "Description trop longue").nullable(),
  ordre: schemaCompteur,
  afficherDansNavigation: z.boolean(),
});

export type SaisieSection = z.infer<typeof schemaSaisieSection>;

/**
 * Saisie de création : la même, plus le code technique.
 *
 * Le code n'est envoyé qu'à la création. Une modification ne peut pas le
 * changer — le schéma le refuse par construction, en ne le déclarant pas.
 */
export const schemaSaisieCreationSection = schemaSaisieSection.extend({ code: schemaCode });

export type SaisieCreationSection = z.infer<typeof schemaSaisieCreationSection>;

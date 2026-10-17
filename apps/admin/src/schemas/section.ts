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

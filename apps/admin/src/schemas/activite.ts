import { z } from "zod";

import {
  ACTIONS_AUDIT,
  ENTITES_AUDIT,
  PERIODES_ACTIVITE,
} from "@/domaine/activite";
import { schemaDateIso, schemaIdentifiant } from "@/schemas/base";

export const schemaActionAudit = z.enum(ACTIONS_AUDIT);
export const schemaEntiteAudit = z.enum(ENTITES_AUDIT);
export const schemaPeriodeActivite = z.enum(PERIODES_ACTIVITE);

export type ActionAudit = z.infer<typeof schemaActionAudit>;
export type EntiteAudit = z.infer<typeof schemaEntiteAudit>;
export type PeriodeActivite = z.infer<typeof schemaPeriodeActivite>;

const schemaJsonObjet = z.record(z.string(), z.unknown());

const champsEntree = {
  action: schemaActionAudit,
  entite: schemaEntiteAudit,
  entiteId: schemaIdentifiant.nullable(),
  resume: z.string().trim().min(3, "Résumé trop court").max(160, "Résumé trop long"),
  ancien: schemaJsonObjet.nullable(),
  nouveau: schemaJsonObjet.nullable(),
};

export const schemaEntreeAudit = z.object(champsEntree).strict();
export type EntreeAudit = z.infer<typeof schemaEntreeAudit>;

export const schemaEvenementAudit = z
  .object({
    ...champsEntree,
    id: schemaIdentifiant,
    acteurId: schemaIdentifiant.nullable(),
    acteurNom: z.string().trim().min(1, "Acteur requis").max(80, "Acteur trop long"),
    ip: z.string().trim().max(45, "Adresse IP trop longue").nullable(),
    creeLe: schemaDateIso,
  })
  .strict();

export type EvenementAudit = z.infer<typeof schemaEvenementAudit>;

export const LONGUEUR_RECHERCHE_ACTIVITE_MAX = 120;

export const schemaFiltresActivite = z
  .object({
    recherche: z.string().max(LONGUEUR_RECHERCHE_ACTIVITE_MAX),
    action: schemaActionAudit.nullable(),
    entite: schemaEntiteAudit.nullable(),
    periode: schemaPeriodeActivite.nullable(),
  })
  .strict();

export type FiltresActivite = z.infer<typeof schemaFiltresActivite>;

export const FILTRES_ACTIVITE_VIDES: FiltresActivite = {
  recherche: "",
  action: null,
  entite: null,
  periode: null,
};

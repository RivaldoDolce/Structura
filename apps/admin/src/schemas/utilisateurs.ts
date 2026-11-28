/**
 * Contrats de l'annuaire des comptes.
 *
 * Le DTO porte le statut en plus des dates du modèle Prisma : l'écran lit un
 * mot, le service lit deux dates. Le raffinement garantit qu'ils racontent
 * toujours la même chose.
 */

import { z } from "zod";

import {
  LONGUEUR_NOM_UTILISATEUR_MAX,
  LONGUEUR_PAYS_UTILISATEUR_MAX,
  LONGUEUR_PRENOM_UTILISATEUR_MAX,
  LONGUEUR_RECHERCHE_UTILISATEUR_MAX,
  LONGUEUR_TELEPHONE_UTILISATEUR_MAX,
  STATUTS_UTILISATEUR,
  telephoneValide,
} from "@/domaine/utilisateurs";

import { schemaRole } from "./admin";
import { schemaDateIso, schemaIdentifiant, schemaTexteOptionnel } from "./base";

export const schemaStatutUtilisateur = z.enum(STATUTS_UTILISATEUR);

export const schemaEmail = z
  .string()
  .trim()
  .max(254, "Adresse électronique trop longue")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Adresse électronique invalide");

const schemaTelephone = schemaTexteOptionnel(
  LONGUEUR_TELEPHONE_UTILISATEUR_MAX,
  "Téléphone"
).refine(
  (valeur) => telephoneValide(valeur),
  "Téléphone invalide : 8 à 15 chiffres, indicatif international accepté"
);

const schemaPrenom = schemaTexteOptionnel(
  LONGUEUR_PRENOM_UTILISATEUR_MAX,
  "Prénom"
);

const schemaPays = schemaTexteOptionnel(LONGUEUR_PAYS_UTILISATEUR_MAX, "Pays");

export const schemaUtilisateurGestion = z
  .object({
    id: schemaIdentifiant,
    prenom: schemaPrenom,
    nom: z
      .string()
      .trim()
      .min(1, "Nom requis")
      .max(LONGUEUR_NOM_UTILISATEUR_MAX, "Nom trop long"),
    email: schemaEmail,
    telephone: schemaTelephone,
    pays: schemaPays,
    role: schemaRole,
    statut: schemaStatutUtilisateur,
    emailVerifieLe: schemaDateIso.nullable(),
    derniereConnexion: schemaDateIso.nullable(),
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
    supprimeLe: schemaDateIso.nullable(),
  })
  .strict()
  .superRefine((utilisateur, contexte) => {
    const incoherent =
      (utilisateur.statut === "REVOQUE") !== (utilisateur.supprimeLe !== null);
    if (incoherent) {
      contexte.addIssue({
        code: "custom",
        path: ["statut"],
        message:
          "Un compte révoqué porte une date de suppression, et lui seul.",
      });
    }

    if (utilisateur.statut === "ACTIF" && utilisateur.emailVerifieLe === null) {
      contexte.addIssue({
        code: "custom",
        path: ["statut"],
        message: "Un compte actif a nécessairement une adresse vérifiée.",
      });
    }

    if (utilisateur.statut === "INVITE" && utilisateur.emailVerifieLe !== null) {
      contexte.addIssue({
        code: "custom",
        path: ["statut"],
        message: "Un compte invité n'a pas encore vérifié son adresse.",
      });
    }
  });

export type UtilisateurGestion = z.infer<typeof schemaUtilisateurGestion>;

export const schemaSaisieIdentite = z
  .object({
    prenom: schemaPrenom,
    nom: z
      .string()
      .trim()
      .min(1, "Nom requis")
      .max(LONGUEUR_NOM_UTILISATEUR_MAX, "Nom trop long"),
    telephone: schemaTelephone,
    pays: schemaPays,
  })
  .strict();

export type SaisieIdentiteUtilisateur = z.infer<typeof schemaSaisieIdentite>;

export const schemaChangementRole = z
  .object({
    role: schemaRole,
  })
  .strict();

export type SaisieChangementRole = z.infer<typeof schemaChangementRole>;

export const schemaFiltresUtilisateurs = z.object({
  recherche: z.string().max(LONGUEUR_RECHERCHE_UTILISATEUR_MAX),
  role: schemaRole.nullable(),
  statut: schemaStatutUtilisateur.nullable(),
});

export type FiltresUtilisateurs = z.infer<typeof schemaFiltresUtilisateurs>;

export const FILTRES_UTILISATEURS_VIDES: FiltresUtilisateurs = {
  recherche: "",
  role: null,
  statut: null,
};

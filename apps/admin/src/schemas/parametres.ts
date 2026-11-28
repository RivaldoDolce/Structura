import { z } from "zod";

import {
  DUREE_REPONSE_MAX,
  DUREE_REPONSE_MIN,
  LONGUEUR_ADRESSE_MAX,
  LONGUEUR_MESSAGE_MAINTENANCE_MAX,
  LONGUEUR_NOM_COMMERCIAL_MAX,
  LONGUEUR_VILLE_MAX,
  SEUIL_PAIEMENT_MAX,
  SEUIL_PAIEMENT_MIN,
} from "@/domaine/parametres";
import { normaliserTelephone, telephoneValide } from "@/domaine/utilisateurs";
import { schemaDateIso, schemaTexteOptionnel } from "@/schemas/base";
import { schemaEmail } from "@/schemas/utilisateurs";

const schemaNomCommercial = z
  .string()
  .trim()
  .min(2, "Nom commercial requis")
  .max(LONGUEUR_NOM_COMMERCIAL_MAX, "Nom commercial trop long");

const schemaTelephoneContact = z
  .string()
  .trim()
  .min(1, "Téléphone requis")
  .max(30, "Téléphone trop long")
  .refine(
    (valeur) => telephoneValide(valeur),
    "Téléphone invalide : 8 à 15 chiffres, indicatif international accepté"
  );

const schemaAdresse = z
  .string()
  .trim()
  .min(5, "Adresse trop courte")
  .max(LONGUEUR_ADRESSE_MAX, "Adresse trop longue");

const schemaVille = z
  .string()
  .trim()
  .min(2, "Ville requise")
  .max(LONGUEUR_VILLE_MAX, "Ville trop longue");

const schemaPays = z.string().trim().min(2, "Pays requis").max(56, "Pays trop long");

const schemaMessageMaintenance = z.preprocess(
  (valeur) =>
    typeof valeur === "string" && valeur.trim().length === 0 ? null : valeur,
  schemaTexteOptionnel(
    LONGUEUR_MESSAGE_MAINTENANCE_MAX,
    "Message de maintenance"
  ).refine(
    (valeur) => valeur === null || valeur.length >= 10,
    "Message de maintenance trop court"
  )
);

const schemaEmailCopie = z.preprocess(
  (valeur) =>
    typeof valeur === "string" && valeur.trim().length === 0 ? null : valeur,
  schemaEmail.nullable()
);

const identite = z
  .object({
    nomCommercial: schemaNomCommercial,
    emailContact: schemaEmail,
    telephoneContact: schemaTelephoneContact,
    adresse: schemaAdresse,
    ville: schemaVille,
    pays: schemaPays,
  })
  .strict();

const exploitation = z
  .object({
    delaiReponseHeures: z
      .number()
      .int("Délai entier attendu")
      .min(DUREE_REPONSE_MIN, "Délai hors bornes")
      .max(DUREE_REPONSE_MAX, "Délai hors bornes"),
    seuilAlertePaiementHeures: z
      .number()
      .int("Seuil entier attendu")
      .min(SEUIL_PAIEMENT_MIN, "Seuil hors bornes")
      .max(SEUIL_PAIEMENT_MAX, "Seuil hors bornes"),
    maintenance: z.boolean(),
    messageMaintenance: schemaMessageMaintenance,
  })
  .strict();

const notifications = z
  .object({
    nouveauLead: z.boolean(),
    paiementEnAttente: z.boolean(),
    budgetChantier: z.boolean(),
    emailCopie: schemaEmailCopie,
  })
  .strict();

const champs = { identite, exploitation, notifications };

interface ContenuMaintenance {
  exploitation: {
    maintenance: boolean;
    messageMaintenance: string | null;
  };
}

function verifierMaintenance(
  valeur: ContenuMaintenance,
  contexte: z.RefinementCtx
): void {
  if (
    valeur.exploitation.maintenance &&
    (valeur.exploitation.messageMaintenance?.length ?? 0) < 10
  ) {
    contexte.addIssue({
      code: "custom",
      path: ["exploitation", "messageMaintenance"],
      message: "Message de maintenance requis (10 caractères minimum)",
    });
  }
}

export const schemaSaisieParametres = z
  .object(champs)
  .strict()
  .superRefine(verifierMaintenance);

export type SaisieParametres = z.infer<typeof schemaSaisieParametres>;

export const schemaParametresPlateforme = z
  .object({
    ...champs,
    misAJourLe: schemaDateIso,
    modifiePar: z.string().trim().min(1, "Auteur requis").max(100, "Auteur trop long"),
  })
  .strict()
  .superRefine(verifierMaintenance);

export type ParametresPlateforme = z.infer<typeof schemaParametresPlateforme>;

/** Le stockage garde le téléphone sous sa forme canonique. */
export function normaliserParametres(saisie: SaisieParametres): SaisieParametres {
  return {
    ...saisie,
    identite: {
      ...saisie.identite,
      telephoneContact: normaliserTelephone(saisie.identite.telephoneContact) ?? "",
    },
  };
}

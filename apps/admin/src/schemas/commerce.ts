import { z } from "zod";

import {
  ACTIONS_AUDIT_COMMERCE,
  LONGUEUR_ARTICLE_COMMERCE_MAX,
  LONGUEUR_AUDIT_COMMERCE_MAX,
  LONGUEUR_CLIENT_COMMERCE_MAX,
  LONGUEUR_EMAIL_COMMERCE_MAX,
  LONGUEUR_FACTURE_COMMERCE_MAX,
  LONGUEUR_MOTIF_COMMERCE_MAX,
  LONGUEUR_NOTES_COMMERCE_MAX,
  LONGUEUR_REFERENCE_COMMERCE_MAX,
  LONGUEUR_URL_COMMERCE_MAX,
  MONTANT_COMMERCE_MAX,
  MOYENS_PAIEMENT,
  STATUTS_COMMANDE,
  STATUTS_PAIEMENT,
  TYPES_COMMANDE,
  urlHttpsValide,
} from "@/domaine/commerce";

import { schemaDateIso, schemaIdentifiant, schemaTexteOptionnel } from "./base";

/**
 * Frontières des commandes et des paiements (cahier §26).
 *
 * Une commande n’est pas créée par l’admin : elle vient du tunnel public.
 * Un paiement non plus : il vient de CinetPay. Les schémas décrivent donc des
 * DTO de lecture, plus une saisie de motif pour les transitions sensibles.
 *
 * Les invariants relient les montants aux statuts : une commande payée ou
 * livrée est soldée, une commande annulée ou remboursée n’a plus d’encaissement
 * net. Sans ces règles, un statut pourrait contredire le montant affiché à côté
 * de lui, et l’opérateur ne saurait plus lequel croire.
 */

const schemaReference = z
  .string()
  .min(2, "Référence trop courte")
  .max(LONGUEUR_REFERENCE_COMMERCE_MAX, "Référence trop longue")
  .regex(
    /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/,
    "Référence invalide : majuscules, chiffres et tirets simples uniquement"
  );

const schemaMontant = z
  .number()
  .int("Montant entier requis")
  .min(0, "Montant négatif interdit")
  .max(MONTANT_COMMERCE_MAX, "Montant au-delà du plafond");

const schemaMontantPaye = z
  .number()
  .int("Montant entier requis")
  .positive("Un paiement porte un montant strictement positif")
  .max(MONTANT_COMMERCE_MAX, "Montant au-delà du plafond");

const schemaClientNom = z
  .string()
  .trim()
  .min(1, "Nom du client requis")
  .max(LONGUEUR_CLIENT_COMMERCE_MAX, "Nom du client trop long");

const schemaClientEmail = z
  .string()
  .trim()
  .email("Email invalide")
  .max(LONGUEUR_EMAIL_COMMERCE_MAX, "Email trop long")
  .nullable();

const schemaReferenceArticle = schemaTexteOptionnel(
  LONGUEUR_ARTICLE_COMMERCE_MAX,
  "Référence d’article"
);

const schemaUrl = z
  .string()
  .trim()
  .max(LONGUEUR_URL_COMMERCE_MAX, "URL trop longue")
  .refine(urlHttpsValide, { message: "URL HTTPS requise" })
  .nullable();

const schemaNotes = z
  .string()
  .trim()
  .min(1, "Notes vides")
  .max(LONGUEUR_NOTES_COMMERCE_MAX, "Notes trop longues")
  .nullable();

export const schemaTypeCommande = z.enum(TYPES_COMMANDE);
export const schemaStatutCommande = z.enum(STATUTS_COMMANDE);
export const schemaMoyenPaiement = z.enum(MOYENS_PAIEMENT);
export const schemaStatutPaiement = z.enum(STATUTS_PAIEMENT);
export const schemaActionAuditCommerce = z.enum(ACTIONS_AUDIT_COMMERCE);

/**
 * Ligne d’audit d’une mutation commerciale.
 *
 * L’acteur vient de la session côté service : il n’est jamais fourni par
 * l’écran. Le motif peut être absent pour une transition banale (livraison),
 * mais il est exigé par le dépôt pour les gestes sensibles.
 */
export const schemaLigneAuditCommerce = z
  .object({
    id: schemaIdentifiant,
    action: schemaActionAuditCommerce,
    acteur: z.string().trim().min(1).max(120),
    motif: z
      .string()
      .trim()
      .min(5)
      .max(LONGUEUR_MOTIF_COMMERCE_MAX)
      .nullable(),
    avant: z.string().trim().min(1).max(80).nullable(),
    apres: z.string().trim().min(1).max(80).nullable(),
    horodatage: schemaDateIso,
  })
  .strict();

export type LigneAuditCommerce = z.infer<typeof schemaLigneAuditCommerce>;

/**
 * DTO `Commande` projeté pour l’administration.
 *
 * `clientNom` et `clientEmail` sont résolus par le service à partir du compte
 * acheteur. `audit` est la projection du journal d’audit liée à cette commande
 * et à ses paiements ; il n’est jamais fourni par l’écran.
 */
export const schemaCommande = z
  .object({
    id: schemaIdentifiant,
    reference: schemaReference,
    clientNom: schemaClientNom,
    clientEmail: schemaClientEmail,
    type: schemaTypeCommande,
    referenceArticle: schemaReferenceArticle,
    montantTotalFcfa: schemaMontant.positive("Le total d’une commande est positif"),
    montantPayeFcfa: schemaMontant,
    statut: schemaStatutCommande,
    factureNumero: z
      .string()
      .trim()
      .min(1, "Numéro de facture vide")
      .max(LONGUEUR_FACTURE_COMMERCE_MAX, "Numéro de facture trop long")
      .nullable(),
    factureUrl: schemaUrl,
    notes: schemaNotes,
    audit: z.array(schemaLigneAuditCommerce).max(LONGUEUR_AUDIT_COMMERCE_MAX),
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
  })
  .strict()
  .superRefine((commande, ctx) => {
    if (commande.montantPayeFcfa > commande.montantTotalFcfa) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["montantPayeFcfa"],
        message: "Le montant payé dépasse le total de la commande.",
      });
    }

    const soldee =
      commande.statut === "PAYE" || commande.statut === "LIVRE";
    if (soldee && commande.montantPayeFcfa !== commande.montantTotalFcfa) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["montantPayeFcfa"],
        message: "Une commande payée ou livrée est intégralement soldée.",
      });
    }

    const sansEncaissement =
      commande.statut === "ANNULE" || commande.statut === "REMBOURSE";
    if (sansEncaissement && commande.montantPayeFcfa !== 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["montantPayeFcfa"],
        message: "Une commande annulée ou remboursée n’a plus d’encaissement net.",
      });
    }

    if (
      commande.statut === "EN_ATTENTE" &&
      commande.montantPayeFcfa >= commande.montantTotalFcfa
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["statut"],
        message: "Une commande intégralement encaissée ne reste pas en attente.",
      });
    }

    if (
      (commande.type === "PLAN" || commande.type === "MEUBLE") &&
      commande.referenceArticle === null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["referenceArticle"],
        message: "Un plan ou un meuble commandé porte sa référence d’article.",
      });
    }
  });

export type Commande = z.infer<typeof schemaCommande>;

/**
 * DTO `Paiement` projeté pour l’administration.
 *
 * `commandeReference` et `clientNom` viennent de la jointure avec la commande
 * et son acheteur : la liste des paiements doit rester lisible sans requête
 * supplémentaire par ligne. `preuveUrl` est un document fourni par le
 * prestataire, jamais une URL composée par l’écran.
 */
export const schemaPaiement = z
  .object({
    id: schemaIdentifiant,
    commandeId: schemaIdentifiant,
    commandeReference: schemaReference,
    clientNom: schemaClientNom,
    referenceCinetpay: z
      .string()
      .trim()
      .min(1, "Référence CinetPay vide")
      .max(120, "Référence CinetPay trop longue")
      .nullable(),
    montantFcfa: schemaMontantPaye,
    moyen: schemaMoyenPaiement,
    statut: schemaStatutPaiement,
    preuveUrl: schemaUrl,
    recuLe: schemaDateIso,
  })
  .strict()
  .superRefine((paiement, ctx) => {
    if (
      (paiement.statut === "SUCCES" || paiement.statut === "REMBOURSE") &&
      paiement.referenceCinetpay === null
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["referenceCinetpay"],
        message: "Un paiement encaissé ou remboursé porte sa référence CinetPay.",
      });
    }
  });

export type Paiement = z.infer<typeof schemaPaiement>;

/** Résultat d’une mutation de paiement : les deux projections qui ont changé. */
export interface ResultatPaiement {
  commande: Commande;
  paiement: Paiement;
}

export const schemaFiltresCommandes = z
  .object({
    recherche: z.string().max(120),
    statut: schemaStatutCommande.nullable(),
    type: schemaTypeCommande.nullable(),
  })
  .strict();

export type FiltresCommandes = z.infer<typeof schemaFiltresCommandes>;

export const FILTRES_COMMANDES_VIDES: FiltresCommandes = {
  recherche: "",
  statut: null,
  type: null,
};

export const schemaFiltresPaiements = z
  .object({
    recherche: z.string().max(120),
    statut: schemaStatutPaiement.nullable(),
    moyen: schemaMoyenPaiement.nullable(),
  })
  .strict();

export type FiltresPaiements = z.infer<typeof schemaFiltresPaiements>;

export const FILTRES_PAIEMENTS_VIDES: FiltresPaiements = {
  recherche: "",
  statut: null,
  moyen: null,
};

/**
 * Saisie d’un motif de transition.
 *
 * Le motif est court mais réel : « ok » n’explique rien à l’audit. Le schéma
 * est strict pour qu’un écran ne puisse pas glisser un montant ou un statut
 * dans la requête d’une action qui n’en attend pas.
 */
export const schemaSaisieMotif = z
  .object({
    motif: z
      .string()
      .trim()
      .min(5, "Motif requis : au moins 5 caractères")
      .max(
        LONGUEUR_MOTIF_COMMERCE_MAX,
        `Motif trop long : ${LONGUEUR_MOTIF_COMMERCE_MAX} caractères au maximum`
      ),
  })
  .strict();

export type SaisieMotif = z.infer<typeof schemaSaisieMotif>;

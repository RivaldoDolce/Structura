import { z } from "zod";

import {
  BORNES_AVANCEMENT,
  CATEGORIES_DEPENSE,
  GRAVITES_HSE,
  LONGUEUR_ASSIGNE_TACHE_MAX,
  LONGUEUR_CLIENT_CHANTIER_MAX,
  LONGUEUR_CONTENU_JOURNAL_MAX,
  LONGUEUR_DESCRIPTION_TACHE_MAX,
  LONGUEUR_EMAIL_CHANTIER_MAX,
  LONGUEUR_JUSTIFICATIF_MAX,
  LONGUEUR_LIBELLE_DEPENSE_MAX,
  LONGUEUR_LOCALISATION_CHANTIER_MAX,
  LONGUEUR_REFERENCE_CHANTIER_MAX,
  LONGUEUR_TITRE_CHANTIER_MAX,
  LONGUEUR_TITRE_JOURNAL_MAX,
  LONGUEUR_TITRE_TACHE_MAX,
  LONGUEUR_TYPE_PROJET_MAX,
  MONTANT_DEPENSE_MAX,
  PHASES_CHANTIER,
  PRIORITES_TACHE,
  STATUTS_APPRO,
  STATUTS_RAPPORT,
  STATUTS_TACHE,
  avancementValidePourPhase,
  dateJourValide,
  urlJustificatifValide,
} from "@/domaine/chantiers";

import {
  schemaDateIso,
  schemaIdentifiant,
  schemaTexteOptionnel,
} from "./base";

/**
 * Frontières des chantiers (cahier §27).
 *
 * Les DTO projettent les modèles Prisma sans les réinventer : un chantier a
 * une phase et un avancement, une tâche a un statut et une priorité, une
 * dépense a un montant et une catégorie. Les saisies sont strictes : un statut
 * ou une phase glissés dans une requête de formulaire sont refusés, pas
 * ignorés.
 *
 * Les sous-dossiers — équipes, rapports, approvisionnements, HSE, documents —
 * restent en lecture dans ce lot. Leur schéma borne ce que l’écran peut
 * afficher, sans ouvrir de mutation que le service ne porte pas encore.
 */

const schemaReference = z
  .string()
  .min(2, "Référence trop courte")
  .max(LONGUEUR_REFERENCE_CHANTIER_MAX, "Référence trop longue")
  .regex(
    /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/,
    "Référence invalide : majuscules, chiffres et tirets simples uniquement"
  );

const schemaMontant = z
  .number()
  .int("Montant entier requis")
  .min(0, "Montant négatif interdit")
  .max(MONTANT_DEPENSE_MAX, "Montant au-delà du plafond");

const schemaDateJour = z
  .string()
  .refine(dateJourValide, { message: "Date invalide (AAAA-MM-JJ)" });

const schemaUrlJustificatif = z
  .string()
  .trim()
  .max(LONGUEUR_JUSTIFICATIF_MAX, "URL trop longue")
  .refine(urlJustificatifValide, { message: "URL HTTPS requise" })
  .nullable();

const schemaPhase = z.enum(PHASES_CHANTIER);
export const schemaStatutTache = z.enum(STATUTS_TACHE);
export type StatutTache = z.infer<typeof schemaStatutTache>;
const schemaPrioriteTache = z.enum(PRIORITES_TACHE);
const schemaCategorieDepense = z.enum(CATEGORIES_DEPENSE);
const schemaStatutAppro = z.enum(STATUTS_APPRO);
const schemaStatutRapport = z.enum(STATUTS_RAPPORT);
const schemaGraviteHSE = z.enum(GRAVITES_HSE);

const schemaTitreTache = z
  .string()
  .trim()
  .min(1, "Titre de tâche requis")
  .max(LONGUEUR_TITRE_TACHE_MAX, "Titre de tâche trop long");

const schemaDescriptionTache = z
  .string()
  .trim()
  .min(1, "Description vide")
  .max(LONGUEUR_DESCRIPTION_TACHE_MAX, "Description trop longue")
  .nullable();

const schemaAssigneTache = z
  .string()
  .trim()
  .min(1, "Assigné vide")
  .max(LONGUEUR_ASSIGNE_TACHE_MAX, "Assigné trop long")
  .nullable();

/**
 * DTO `Chantier`.
 *
 * `dateFinReelle` n’existe que pour un chantier livré : une opération en cours
 * qui porte une date de fin réelle serait un dossier clos qui s’ignore.
 */
export const schemaChantier = z
  .object({
    id: schemaIdentifiant,
    reference: schemaReference,
    clientNom: z
      .string()
      .trim()
      .min(1, "Nom du client requis")
      .max(LONGUEUR_CLIENT_CHANTIER_MAX, "Nom du client trop long"),
    clientEmail: z
      .string()
      .trim()
      .email("Email invalide")
      .max(LONGUEUR_EMAIL_CHANTIER_MAX, "Email trop long")
      .nullable(),
    titre: z
      .string()
      .trim()
      .min(1, "Titre requis")
      .max(LONGUEUR_TITRE_CHANTIER_MAX, "Titre trop long"),
    localisation: z
      .string()
      .trim()
      .min(1, "Localisation requise")
      .max(LONGUEUR_LOCALISATION_CHANTIER_MAX, "Localisation trop longue"),
    typeProjet: z
      .string()
      .trim()
      .min(1, "Type de projet requis")
      .max(LONGUEUR_TYPE_PROJET_MAX, "Type de projet trop long"),
    phase: schemaPhase,
    surfaceM2: z
      .number()
      .positive("Surface strictement positive")
      .max(1_000_000, "Surface au-delà du plafond")
      .nullable(),
    nbNiveaux: z
      .number()
      .int("Nombre de niveaux entier")
      .min(0, "Nombre de niveaux négatif")
      .max(100, "Nombre de niveaux au-delà du plafond")
      .nullable(),
    budgetTotal: schemaMontant.nullable(),
    dateDebut: schemaDateJour.nullable(),
    dateFinPrevue: schemaDateJour.nullable(),
    dateFinReelle: schemaDateJour.nullable(),
    pourcentageAvancement: z
      .number()
      .int("Avancement entier requis")
      .min(0, "Avancement négatif")
      .max(100, "Avancement au-delà de 100 %"),
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
  })
  .strict()
  .superRefine((chantier, ctx) => {
    if (!avancementValidePourPhase(chantier.phase, chantier.pourcentageAvancement)) {
      const bornes = BORNES_AVANCEMENT[chantier.phase];
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pourcentageAvancement"],
        message:
          `Pour la phase ${chantier.phase}, l’avancement doit être compris ` +
          `entre ${bornes.min} et ${bornes.max} %.`,
      });
    }

    if (
      chantier.dateDebut !== null &&
      chantier.dateFinPrevue !== null &&
      chantier.dateFinPrevue < chantier.dateDebut
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateFinPrevue"],
        message: "La fin prévue ne peut pas précéder le début.",
      });
    }

    if (
      chantier.dateDebut !== null &&
      chantier.dateFinReelle !== null &&
      chantier.dateFinReelle < chantier.dateDebut
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateFinReelle"],
        message: "La fin réelle ne peut pas précéder le début.",
      });
    }

    if (chantier.phase === "LIVRAISON" && chantier.dateFinReelle === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateFinReelle"],
        message: "Un chantier livré porte sa date de fin réelle.",
      });
    }

    if (chantier.phase !== "LIVRAISON" && chantier.dateFinReelle !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateFinReelle"],
        message: "Seul un chantier livré porte une date de fin réelle.",
      });
    }
  });

export type Chantier = z.infer<typeof schemaChantier>;

/** DTO `Tache`, avec ses dates civiles et son ordre d’exécution. */
export const schemaTache = z
  .object({
    id: schemaIdentifiant,
    chantierId: schemaIdentifiant,
    titre: schemaTitreTache,
    description: schemaDescriptionTache,
    statut: schemaStatutTache,
    priorite: schemaPrioriteTache,
    dateDebut: schemaDateJour.nullable(),
    dateFin: schemaDateJour.nullable(),
    assigneA: schemaAssigneTache,
    ordre: z.number().int("Ordre entier requis").min(0, "Ordre négatif"),
    creeLe: schemaDateIso,
    misAJourLe: schemaDateIso,
  })
  .strict()
  .superRefine((tache, ctx) => {
    if (
      tache.dateDebut !== null &&
      tache.dateFin !== null &&
      tache.dateFin < tache.dateDebut
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dateFin"],
        message: "La fin ne peut pas précéder le début.",
      });
    }
  });

export type Tache = z.infer<typeof schemaTache>;

/** Entrée du journal de chantier : une trace datée, jamais modifiée. */
export const schemaEntreeJournal = z
  .object({
    id: schemaIdentifiant,
    chantierId: schemaIdentifiant,
    titre: z
      .string()
      .trim()
      .min(1, "Titre requis")
      .max(LONGUEUR_TITRE_JOURNAL_MAX, "Titre trop long"),
    contenu: z
      .string()
      .trim()
      .min(1, "Contenu requis")
      .max(LONGUEUR_CONTENU_JOURNAL_MAX, "Contenu trop long"),
    publieLe: schemaDateIso,
    publiePar: z.string().trim().min(1).max(120),
  })
  .strict();

export type EntreeJournal = z.infer<typeof schemaEntreeJournal>;

/** Dépense de chantier, justificatif HTTPS facultatif. */
export const schemaDepenseChantier = z
  .object({
    id: schemaIdentifiant,
    chantierId: schemaIdentifiant,
    libelle: z
      .string()
      .trim()
      .min(1, "Libellé requis")
      .max(LONGUEUR_LIBELLE_DEPENSE_MAX, "Libellé trop long"),
    montantFcfa: schemaMontant.positive("Une dépense porte un montant positif"),
    categorie: schemaCategorieDepense,
    justificatifUrl: schemaUrlJustificatif,
    dateDepense: schemaDateJour,
    creeLe: schemaDateIso,
  })
  .strict();

export type DepenseChantier = z.infer<typeof schemaDepenseChantier>;

/** Équipe affectée au chantier — lecture seule dans ce lot. */
export const schemaEquipeChantier = z
  .object({
    id: schemaIdentifiant,
    chantierId: schemaIdentifiant,
    nom: z.string().trim().min(1).max(120),
    chefEquipe: z.string().trim().min(1).max(120).nullable(),
    effectif: z.number().int().min(0).max(10_000),
    specialite: z.string().trim().min(1).max(120).nullable(),
  })
  .strict();

export type EquipeChantier = z.infer<typeof schemaEquipeChantier>;

/** Rapport journalier — lecture seule dans ce lot. */
export const schemaRapportJournalier = z
  .object({
    id: schemaIdentifiant,
    chantierId: schemaIdentifiant,
    date: schemaDateJour,
    meteo: z.string().trim().min(1).max(120).nullable(),
    effectif: z.number().int().min(0).max(10_000),
    travaux: z.string().trim().min(1).max(LONGUEUR_CONTENU_JOURNAL_MAX),
    statut: schemaStatutRapport,
    publieLe: schemaDateIso.nullable(),
  })
  .strict();

export type RapportJournalier = z.infer<typeof schemaRapportJournalier>;

/** Demande d’approvisionnement — lecture seule dans ce lot. */
export const schemaDemandeAppro = z
  .object({
    id: schemaIdentifiant,
    chantierId: schemaIdentifiant,
    materiel: z.string().trim().min(1).max(160),
    quantite: z.string().trim().min(1).max(40),
    unite: z.string().trim().min(1).max(20),
    fournisseur: z.string().trim().min(1).max(120).nullable(),
    coutEstime: schemaMontant.nullable(),
    urgence: schemaPrioriteTache,
    statut: schemaStatutAppro,
    creeLe: schemaDateIso,
  })
  .strict();

export type DemandeAppro = z.infer<typeof schemaDemandeAppro>;

/** Incident HSE — lecture seule dans ce lot. */
export const schemaIncidentHSE = z
  .object({
    id: schemaIdentifiant,
    chantierId: schemaIdentifiant,
    date: schemaDateJour,
    type: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(LONGUEUR_CONTENU_JOURNAL_MAX),
    gravite: schemaGraviteHSE,
    blesses: z.number().int().min(0).max(1_000),
    mesures: z.string().trim().min(1).max(LONGUEUR_CONTENU_JOURNAL_MAX).nullable(),
    traiteLe: schemaDateIso.nullable(),
  })
  .strict();

export type IncidentHSE = z.infer<typeof schemaIncidentHSE>;

/** Document de chantier — lecture seule, lien HTTPS obligatoire. */
export const schemaDocumentChantier = z
  .object({
    id: schemaIdentifiant,
    chantierId: schemaIdentifiant,
    nom: z.string().trim().min(1).max(160),
    type: z.string().trim().min(1).max(80),
    fichierUrl: z
      .string()
      .trim()
      .max(LONGUEUR_JUSTIFICATIF_MAX)
      .refine(urlJustificatifValide, { message: "URL HTTPS requise" }),
    taille: z.number().int().min(0).max(1_000_000_000).nullable(),
    creeLe: schemaDateIso,
  })
  .strict();

export type DocumentChantier = z.infer<typeof schemaDocumentChantier>;

/** Dossier complet d’un chantier, consommé par l’écran de détail. */
export const schemaDossierChantier = z
  .object({
    chantier: schemaChantier,
    taches: z.array(schemaTache),
    journal: z.array(schemaEntreeJournal),
    depenses: z.array(schemaDepenseChantier),
    equipes: z.array(schemaEquipeChantier),
    rapports: z.array(schemaRapportJournalier),
    approvisionnements: z.array(schemaDemandeAppro),
    incidents: z.array(schemaIncidentHSE),
    documents: z.array(schemaDocumentChantier),
  })
  .strict();

export type DossierChantier = z.infer<typeof schemaDossierChantier>;

/** Saisie de tâche : jamais le statut, l’ordre ni les dates techniques. */
export const schemaSaisieTache = z
  .object({
    titre: schemaTitreTache,
    description: schemaDescriptionTache,
    priorite: schemaPrioriteTache,
    dateDebut: schemaDateJour.nullable(),
    dateFin: schemaDateJour.nullable(),
    assigneA: schemaAssigneTache,
  })
  .strict();

export type SaisieTache = z.infer<typeof schemaSaisieTache>;

/** Saisie d’une entrée de journal : l’auteur et la date viennent du service. */
export const schemaSaisieJournal = z
  .object({
    titre: z
      .string()
      .trim()
      .min(1, "Titre requis")
      .max(LONGUEUR_TITRE_JOURNAL_MAX, "Titre trop long"),
    contenu: z
      .string()
      .trim()
      .min(1, "Contenu requis")
      .max(LONGUEUR_CONTENU_JOURNAL_MAX, "Contenu trop long"),
  })
  .strict();

export type SaisieJournal = z.infer<typeof schemaSaisieJournal>;

/** Saisie d’une dépense : le montant reste un entier positif en FCFA. */
export const schemaSaisieDepense = z
  .object({
    libelle: z
      .string()
      .trim()
      .min(1, "Libellé requis")
      .max(LONGUEUR_LIBELLE_DEPENSE_MAX, "Libellé trop long"),
    montantFcfa: schemaMontant.positive("Montant strictement positif"),
    categorie: schemaCategorieDepense,
    dateDepense: schemaDateJour,
    justificatifUrl: schemaUrlJustificatif,
  })
  .strict();

export type SaisieDepense = z.infer<typeof schemaSaisieDepense>;

/** Saisie d’avancement : un entier, borné par la phase dans le dépôt. */
export const schemaSaisieAvancement = z
  .object({
    pourcentage: z
      .number()
      .int("Avancement entier requis")
      .min(0, "Avancement négatif")
      .max(100, "Avancement au-delà de 100 %"),
  })
  .strict();

export type SaisieAvancement = z.infer<typeof schemaSaisieAvancement>;

export const schemaFiltresChantiers = z
  .object({
    recherche: z.string().max(120),
    phase: schemaPhase.nullable(),
  })
  .strict();

export type FiltresChantiers = z.infer<typeof schemaFiltresChantiers>;

export const FILTRES_CHANTIERS_VIDES: FiltresChantiers = {
  recherche: "",
  phase: null,
};

/** Texte facultatif de fiche chantier, partagé par le formulaire d’édition. */
export const schemaTexteChantier = schemaTexteOptionnel(
  LONGUEUR_LOCALISATION_CHANTIER_MAX,
  "Texte"
);

import { normaliserComparaison, slugifier } from "./texte";

import type { FiltresLeads, Lead, SaisieLead } from "@/schemas/leads";

/**
 * Règles métier des leads (cahier §24).
 *
 * Un lead est un contact commercial : nom, source, statut, score et assigné.
 * Le score se calcule selon les règles métier, jamais saisi à la main. Ces
 * règles vivent hors de l'écran pour que le formulaire, la liste, le dépôt
 * mock et le futur service répondent pareil.
 */

/* ------------------------------------------------------------------ */
/* Limites éditoriales                                                */
/* ------------------------------------------------------------------ */

/** La référence est l'identité technique : courte, dictable à voix haute. */
export const LONGUEUR_REFERENCE_LEAD_MIN = 2;
export const LONGUEUR_REFERENCE_LEAD_MAX = 40;
export const LONGUEUR_NOM_LEAD_MAX = 120;
export const LONGUEUR_TELEPHONE_LEAD_MAX = 30;
export const LONGUEUR_EMAIL_LEAD_MAX = 120;
export const LONGUEUR_VILLE_LEAD_MAX = 80;
export const LONGUEUR_BESOIN_LEAD_MAX = 200;
export const LONGUEUR_ASSIGNE_LEAD_MAX = 120;
/** Une note d'activité reste un compte rendu court, pas un document. */
export const LONGUEUR_ACTIVITE_LEAD_MAX = 2_000;

/** Score : entier de 0 à 100, jamais saisi à la main. */
export const SCORE_LEAD_MIN = 0;
export const SCORE_LEAD_MAX = 100;

/** Motif de référence : majuscules, chiffres et tirets simples, comme le site. */
const MOTIF_REFERENCE = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

/**
 * Référence proposée depuis le nom : majuscules, sans accents, tirets simples.
 *
 * Proposée, jamais imposée — le formulaire la laisse corriger — et figée
 * après création : le service la déclarera unique.
 */
export function referenceDepuisNom(nom: string): string {
  return slugifier(nom, LONGUEUR_REFERENCE_LEAD_MAX).toLocaleUpperCase("fr-FR");
}

/** Vérifie le format d'une référence, sans expliquer : pour les gardes internes. */
export function referenceValide(reference: unknown): boolean {
  return (
    typeof reference === "string" &&
    reference.length >= LONGUEUR_REFERENCE_LEAD_MIN &&
    reference.length <= LONGUEUR_REFERENCE_LEAD_MAX &&
    MOTIF_REFERENCE.test(reference)
  );
}

/** Motif de refus d'une référence, dans la langue de l'écran. */
export function raisonRefusReferenceLead(reference: string): string | null {
  if (!referenceValide(reference)) {
    return (
      "Référence invalide : majuscules, chiffres et tirets simples, " +
      `de ${LONGUEUR_REFERENCE_LEAD_MIN} à ${LONGUEUR_REFERENCE_LEAD_MAX} caractères, ` +
      "sans séparateur en tête ni en fin."
    );
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Sources de lead                                                    */
/* ------------------------------------------------------------------ */

/** Liste fermée des sources de lead, identique à celle du site public. */
export const SOURCES_LEAD = ["FORMULAIRE", "WHATSAPP", "APPEL", "EMAIL"] as const;

/** Libellé lisible de chaque source, pour les sélecteurs et les badges. */
export const LIBELLES_SOURCES: Record<(typeof SOURCES_LEAD)[number], string> = {
  FORMULAIRE: "Formulaire web",
  WHATSAPP: "WhatsApp",
  APPEL: "Appel téléphonique",
  EMAIL: "Email",
};

export type SourceLead = (typeof SOURCES_LEAD)[number];

/* ------------------------------------------------------------------ */
/* Statuts de lead                                                    */
/* ------------------------------------------------------------------ */

/** Liste fermée des statuts de lead, identique à celle du site public. */
export const STATUTS_LEAD = [
  "NOUVEAU",
  "QUALIFIE",
  "EN_COURS",
  "CONVERTI",
  "PERDU",
] as const;

/** Libellé lisible de chaque statut, pour les sélecteurs et les badges. */
export const LIBELLES_STATUTS: Record<(typeof STATUTS_LEAD)[number], string> = {
  NOUVEAU: "Nouveau",
  QUALIFIE: "Qualifié",
  EN_COURS: "En cours",
  CONVERTI: "Converti",
  PERDU: "Perdu",
};

export type StatutLead = (typeof STATUTS_LEAD)[number];

/**
 * Machine à états du lead.
 *
 * Un statut ne se saisit pas : il se gagne par une transition explicite.
 * `CONVERTI` et `PERDU` sont terminaux — un lead converti ne se rejoue pas,
 * et rouvrir un lead perdu demanderait une règle commerciale qui n'existe pas
 * encore. `QUALIFIE` peut revenir à `NOUVEAU` : une qualification se corrige.
 */
export const TRANSITIONS_LEAD: Record<StatutLead, readonly StatutLead[]> = {
  NOUVEAU: ["QUALIFIE", "PERDU"],
  QUALIFIE: ["NOUVEAU", "EN_COURS", "CONVERTI", "PERDU"],
  EN_COURS: ["CONVERTI", "PERDU"],
  CONVERTI: [],
  PERDU: [],
};

/** Vrai si le passage d'un statut à l'autre est autorisé. */
export function transitionLeadAutorisee(
  depuis: StatutLead,
  vers: StatutLead
): boolean {
  return TRANSITIONS_LEAD[depuis].includes(vers);
}

/** Motif de refus d'une transition, ou `null` si elle est permise. */
export function raisonRefusTransitionLead(
  depuis: StatutLead,
  vers: StatutLead
): string | null {
  if (transitionLeadAutorisee(depuis, vers)) {
    return null;
  }

  if (depuis === "CONVERTI") {
    return "Ce lead est converti : son statut ne change plus.";
  }
  if (depuis === "PERDU") {
    return "Ce lead est perdu : son statut ne change plus.";
  }

  return (
    `Transition impossible de « ${LIBELLES_STATUTS[depuis]} » ` +
    `vers « ${LIBELLES_STATUTS[vers]} ».`
  );
}

/** Motif de refus d'une modification, ou `null` si la fiche reste éditable. */
export function raisonRefusModificationLead(
  lead: Pick<Lead, "statut">
): string | null {
  return lead.statut === "CONVERTI"
    ? "Ce lead est converti : il ne se modifie plus."
    : null;
}

/* ------------------------------------------------------------------ */
/* Activités                                                          */
/* ------------------------------------------------------------------ */

/** Types d'activité d'un lead, alignés sur les canaux de contact. */
export const TYPES_ACTIVITE_LEAD = [
  "APPEL",
  "EMAIL",
  "REUNION",
  "NOTE",
  "WHATSAPP",
] as const;

export const LIBELLES_ACTIVITE_LEAD: Record<
  (typeof TYPES_ACTIVITE_LEAD)[number],
  string
> = {
  APPEL: "Appel",
  EMAIL: "Email",
  REUNION: "Réunion",
  NOTE: "Note",
  WHATSAPP: "WhatsApp",
};

export type TypeActiviteLead = (typeof TYPES_ACTIVITE_LEAD)[number];

/* ------------------------------------------------------------------ */
/* Erreurs de saisie                                                  */
/* ------------------------------------------------------------------ */

/** Ordre des champs tel que le formulaire les affiche. */
export const CHAMPS_SAISIE_LEAD = [
  "nom",
  "source",
  "telephone",
  "email",
  "ville",
  "budget",
  "besoin",
  "assigne",
] as const;

export type ChampSaisieLead = (typeof CHAMPS_SAISIE_LEAD)[number];

/** Erreurs de saisie, indexées par champ. */
export type ErreursSaisieLead = Partial<Record<ChampSaisieLead, string>>;

/**
 * Valide une saisie de lead et retourne les erreurs champ par champ.
 *
 * Le domaine valide les invariants que le schéma Zod ne peut pas porter
 * (téléphone mal formé, budget hors du plafond FCFA). Le statut et le score
 * n'en font pas partie : ils ne se saisissent pas.
 */
export function erreursSaisieLead(saisie: SaisieLead): ErreursSaisieLead {
  const erreurs: ErreursSaisieLead = {};

  if (saisie.nom.trim().length === 0) {
    erreurs.nom = "Nom requis";
  } else if (saisie.nom.length > LONGUEUR_NOM_LEAD_MAX) {
    erreurs.nom = "Nom trop long";
  }

  if (!SOURCES_LEAD.includes(saisie.source)) {
    erreurs.source = "Choisissez une source valide.";
  }

  if (
    saisie.telephone !== undefined &&
    saisie.telephone !== null &&
    saisie.telephone.trim().length > 0
  ) {
    if (!/^\+?[\d\s\-()]{7,}$/.test(saisie.telephone)) {
      erreurs.telephone = "Numéro de téléphone invalide.";
    } else if (saisie.telephone.length > LONGUEUR_TELEPHONE_LEAD_MAX) {
      erreurs.telephone = "Numéro de téléphone trop long.";
    }
  }

  if (
    saisie.email !== undefined &&
    saisie.email !== null &&
    saisie.email.trim().length > 0
  ) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(saisie.email)) {
      erreurs.email = "Adresse email invalide.";
    } else if (saisie.email.length > LONGUEUR_EMAIL_LEAD_MAX) {
      erreurs.email = "Adresse email trop longue.";
    }
  }

  if (
    saisie.ville !== undefined &&
    saisie.ville !== null &&
    saisie.ville.length > LONGUEUR_VILLE_LEAD_MAX
  ) {
    erreurs.ville = "Ville trop longue.";
  }

  if (
    saisie.besoin !== undefined &&
    saisie.besoin !== null &&
    saisie.besoin.length > LONGUEUR_BESOIN_LEAD_MAX
  ) {
    erreurs.besoin = "Besoin trop long.";
  }

  if (
    saisie.budget !== undefined &&
    saisie.budget !== null &&
    (!Number.isInteger(saisie.budget) || saisie.budget < 0)
  ) {
    erreurs.budget = "Budget en FCFA invalide.";
  }

  if (
    saisie.assigne !== undefined &&
    saisie.assigne !== null &&
    saisie.assigne.length > LONGUEUR_ASSIGNE_LEAD_MAX
  ) {
    erreurs.assigne = "Nom de l'assigné trop long.";
  }

  return erreurs;
}

/** Motif de refus global, ou `null` si la saisie est valide. */
export function raisonRefusSaisieLead(saisie: SaisieLead): string | null {
  const erreurs = erreursSaisieLead(saisie);
  for (const champ of CHAMPS_SAISIE_LEAD) {
    const message = erreurs[champ];
    if (message) {
      return message;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Score du lead                                                      */
/* ------------------------------------------------------------------ */

/**
 * Calcule le score d'un lead (0-100) selon sa source et son budget.
 *
 * Le score est calculé par le domaine, jamais saisi à la main. Il reflète
 * la probabilité de conversion : un lead WhatsApp avec un gros budget a un
 * score plus élevé qu'un lead formulaire avec un petit budget.
 *
 * Les poids sont volontairement simples et lisibles : ils pourront être
 * affinés en Phase 6 quand le service connaîtra les vrais taux de conversion.
 */
export function scoreLead(lead: {
  source: SourceLead;
  budget: number;
}): number {
  let score = 30; // Base : tout lead a un score minimum

  // Source : WhatsApp et appel sont plus chauds que formulaire et email
  if (lead.source === "WHATSAPP") {
    score += 25;
  } else if (lead.source === "APPEL") {
    score += 20;
  } else if (lead.source === "FORMULAIRE") {
    score += 15;
  } else if (lead.source === "EMAIL") {
    score += 10;
  }

  // Budget : plus le budget est élevé, plus le score augmente
  if (lead.budget >= 50_000_000) {
    score += 30;
  } else if (lead.budget >= 20_000_000) {
    score += 20;
  } else if (lead.budget >= 5_000_000) {
    score += 10;
  } else if (lead.budget > 0) {
    score += 5;
  }

  return Math.min(SCORE_LEAD_MAX, Math.max(SCORE_LEAD_MIN, score));
}

/* ------------------------------------------------------------------ */
/* Filtrage et tri                                                    */
/* ------------------------------------------------------------------ */

/**
 * Filtre la liste, sans réordonner.
 *
 * La recherche ignore accents et casse sur référence, nom et ville.
 * La source et le statut sont des filtres exacts.
 */
export function filtrerLeads(
  leads: readonly Lead[],
  filtres: FiltresLeads
): Lead[] {
  const recherche = normaliserComparaison(filtres.recherche.trim());

  return leads.filter((lead) => {
    if (filtres.source !== null && lead.source !== filtres.source) {
      return false;
    }
    if (filtres.statut !== null && lead.statut !== filtres.statut) {
      return false;
    }
    if (recherche.length === 0) {
      return true;
    }

    return [
      lead.reference,
      lead.nom,
      lead.ville ?? "",
      lead.besoin ?? "",
    ].some((texte) => normaliserComparaison(texte).includes(recherche));
  });
}

/**
 * Trie la file de travail : dernière activité d'abord, nom en départage.
 *
 * Un lead se travaille par activité récente : le plus récent en tête.
 * Un tri stable évite à l'opérateur de relire la file à chaque visite.
 */
export function trierLeads(leads: readonly Lead[]): Lead[] {
  return [...leads].sort((a, b) => {
    const difference =
      Date.parse(b.derniereActivite ?? "") -
      Date.parse(a.derniereActivite ?? "");
    return difference !== 0 ? difference : a.nom.localeCompare(b.nom, "fr");
  });
}

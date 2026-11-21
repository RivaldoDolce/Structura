import { normaliserComparaison, slugifier } from "./texte";

import type { Devis, FiltresDevis, SaisieDevis } from "@/schemas/devis";

/**
 * Règles métier des devis (cahier §25).
 *
 * Un devis n'est pas un contenu éditorial : c'est une proposition commerciale
 * datée, avec un montant et une échéance. Son statut se gagne par une
 * transition explicite — jamais par un formulaire — et un devis clos ne se
 * modifie plus. Ces règles vivent hors de l'écran pour que le formulaire, la
 * liste, le dépôt mock et le futur service répondent pareil.
 */

/* ------------------------------------------------------------------ */
/* Limites                                                            */
/* ------------------------------------------------------------------ */

/** La référence est l'identité technique : courte, dictable à voix haute. */
export const LONGUEUR_REFERENCE_DEVIS_MIN = 2;
export const LONGUEUR_REFERENCE_DEVIS_MAX = 40;
export const LONGUEUR_CLIENT_NOM_DEVIS_MAX = 120;
export const LONGUEUR_CLIENT_EMAIL_DEVIS_MAX = 120;
export const LONGUEUR_CLIENT_TELEPHONE_DEVIS_MAX = 30;
export const LONGUEUR_NOTES_DEVIS_MAX = 500;
export const LONGUEUR_HISTORIQUE_DEVIS_MAX = 2_000;

/** Le franc CFA ne porte pas de décimale : un montant est un entier positif. */
export const MONTANT_DEVIS_MIN = 0;
export const MONTANT_DEVIS_MAX = 999_999_999_999;

const MOTIF_REFERENCE = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;
const MOTIF_DATE_JOUR = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Référence proposée depuis le nom du client : majuscules, sans accents.
 *
 * Proposée, jamais imposée — le formulaire la laisse corriger — et figée après
 * création : le service la déclarera unique.
 */
export function referenceDepuisClient(clientNom: string): string {
  return slugifier(clientNom, LONGUEUR_REFERENCE_DEVIS_MAX).toLocaleUpperCase("fr-FR");
}

export function referenceValide(reference: unknown): boolean {
  return (
    typeof reference === "string" &&
    reference.length >= LONGUEUR_REFERENCE_DEVIS_MIN &&
    reference.length <= LONGUEUR_REFERENCE_DEVIS_MAX &&
    MOTIF_REFERENCE.test(reference)
  );
}

/** Motif de refus d'une référence, dans la langue de l'écran. */
export function raisonRefusReferenceDevis(reference: string): string | null {
  if (!referenceValide(reference)) {
    return (
      "Référence invalide : majuscules, chiffres et tirets simples, " +
      `de ${LONGUEUR_REFERENCE_DEVIS_MIN} à ${LONGUEUR_REFERENCE_DEVIS_MAX} caractères, ` +
      "sans séparateur en tête ni en fin."
    );
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Statuts et machine à états                                         */
/* ------------------------------------------------------------------ */

/** Liste fermée des statuts du devis, identique à celle du cahier §25. */
export const STATUTS_DEVIS = [
  "RECU",
  "QUALIFIE",
  "EN_COURS",
  "ACCEPTE",
  "REFUSE",
  "EXPIRE",
] as const;

export type StatutDevis = (typeof STATUTS_DEVIS)[number];

/** Libellé lisible de chaque statut, pour les sélecteurs, badges et messages. */
export const LIBELLES_STATUTS_DEVIS: Record<StatutDevis, string> = {
  RECU: "Reçu",
  QUALIFIE: "Qualifié",
  EN_COURS: "En cours",
  ACCEPTE: "Accepté",
  REFUSE: "Refusé",
  EXPIRE: "Expiré",
};

/**
 * Transitions autorisées.
 *
 * `RECU → QUALIFIE` ouvre le travail ; `QUALIFIE → RECU` corrige une
 * qualification trop rapide. Une fois `ACCEPTE`, `REFUSE` ou `EXPIRE`, le
 * devis est clos : rouvrir une décision commerciale demanderait un avenant,
 * pas un clic.
 */
export const TRANSITIONS_DEVIS: Record<StatutDevis, readonly StatutDevis[]> = {
  RECU: ["QUALIFIE", "REFUSE", "EXPIRE"],
  QUALIFIE: ["RECU", "EN_COURS", "REFUSE", "EXPIRE"],
  EN_COURS: ["ACCEPTE", "REFUSE", "EXPIRE"],
  ACCEPTE: [],
  REFUSE: [],
  EXPIRE: [],
};

export function transitionDevisAutorisee(
  depuis: StatutDevis,
  vers: StatutDevis
): boolean {
  return TRANSITIONS_DEVIS[depuis].includes(vers);
}

/** Motif de refus d'une transition, ou `null` si elle est permise. */
export function raisonRefusTransitionDevis(
  depuis: StatutDevis,
  vers: StatutDevis
): string | null {
  if (transitionDevisAutorisee(depuis, vers)) {
    return null;
  }

  if (depuis === "ACCEPTE") {
    return "Ce devis est accepté : son statut ne change plus.";
  }
  if (depuis === "REFUSE") {
    return "Ce devis est refusé : son statut ne change plus.";
  }
  if (depuis === "EXPIRE") {
    return "Ce devis est expiré : son statut ne change plus.";
  }

  return (
    `Transition impossible de « ${LIBELLES_STATUTS_DEVIS[depuis]} » ` +
    `vers « ${LIBELLES_STATUTS_DEVIS[vers]} ».`
  );
}

/** Motif de refus d'une modification, ou `null` si la fiche reste éditable. */
export function raisonRefusModificationDevis(
  devis: Pick<Devis, "statut">
): string | null {
  switch (devis.statut) {
    case "ACCEPTE":
      return "Ce devis est accepté : il ne se modifie plus.";
    case "REFUSE":
      return "Ce devis est refusé : il ne se modifie plus.";
    case "EXPIRE":
      return "Ce devis est expiré : il ne se modifie plus.";
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Erreurs de saisie                                                  */
/* ------------------------------------------------------------------ */

/** Ordre des champs tel que le formulaire les affiche. */
export const CHAMPS_SAISIE_DEVIS = [
  "leadId",
  "clientNom",
  "clientEmail",
  "clientTelephone",
  "montantEstime",
  "montantFinal",
  "expiration",
  "pdf",
  "notes",
  "historique",
] as const;

export type ChampSaisieDevis = (typeof CHAMPS_SAISIE_DEVIS)[number];

export type ErreursSaisieDevis = Partial<Record<ChampSaisieDevis, string>>;

/** Vrai si la chaîne est une date civile réelle au format `AAAA-MM-JJ`. */
export function dateJourValide(valeur: unknown): boolean {
  if (typeof valeur !== "string" || !MOTIF_DATE_JOUR.test(valeur)) {
    return false;
  }
  const date = new Date(`${valeur}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === valeur
  );
}

/**
 * Valide une saisie de devis et retourne les erreurs champ par champ.
 *
 * Le domaine valide les invariants que le schéma Zod ne porte pas (téléphone
 * mal formé, date civile réelle, cohérence des montants). Le statut et la
 * référence n'en font pas partie : le premier se gagne par transition, la
 * seconde est contrôlée séparément à la création.
 */
export function erreursSaisieDevis(saisie: SaisieDevis): ErreursSaisieDevis {
  const erreurs: ErreursSaisieDevis = {};

  if (saisie.clientNom.trim().length === 0) {
    erreurs.clientNom = "Nom du client requis";
  } else if (saisie.clientNom.length > LONGUEUR_CLIENT_NOM_DEVIS_MAX) {
    erreurs.clientNom = "Nom du client trop long";
  }

  if (
    saisie.clientEmail !== undefined &&
    saisie.clientEmail !== null &&
    saisie.clientEmail.trim().length > 0
  ) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(saisie.clientEmail)) {
      erreurs.clientEmail = "Adresse email invalide.";
    } else if (saisie.clientEmail.length > LONGUEUR_CLIENT_EMAIL_DEVIS_MAX) {
      erreurs.clientEmail = "Adresse email trop longue.";
    }
  }

  if (
    saisie.clientTelephone !== undefined &&
    saisie.clientTelephone !== null &&
    saisie.clientTelephone.trim().length > 0
  ) {
    if (!/^\+?[\d\s\-()]{7,}$/.test(saisie.clientTelephone)) {
      erreurs.clientTelephone = "Numéro de téléphone invalide.";
    } else if (saisie.clientTelephone.length > LONGUEUR_CLIENT_TELEPHONE_DEVIS_MAX) {
      erreurs.clientTelephone = "Numéro de téléphone trop long.";
    }
  }

  if (!montantValide(saisie.montantEstime)) {
    erreurs.montantEstime = `Montant entier compris entre ${MONTANT_DEVIS_MIN} et ${MONTANT_DEVIS_MAX} FCFA.`;
  }

  if (
    saisie.montantFinal !== undefined &&
    saisie.montantFinal !== null &&
    !montantValide(saisie.montantFinal)
  ) {
    erreurs.montantFinal = `Montant final entier compris entre ${MONTANT_DEVIS_MIN} et ${MONTANT_DEVIS_MAX} FCFA.`;
  }

  if (saisie.expiration !== null && saisie.expiration !== undefined) {
    if (!dateJourValide(saisie.expiration)) {
      erreurs.expiration = "Date d'expiration invalide (AAAA-MM-JJ).";
    }
  }

  if (
    saisie.notes !== undefined &&
    saisie.notes !== null &&
    saisie.notes.length > LONGUEUR_NOTES_DEVIS_MAX
  ) {
    erreurs.notes = "Notes trop longues.";
  }

  if (
    saisie.historique !== undefined &&
    saisie.historique !== null &&
    saisie.historique.length > LONGUEUR_HISTORIQUE_DEVIS_MAX
  ) {
    erreurs.historique = "Historique trop long.";
  }

  return erreurs;
}

/** Motif de refus global, ou `null` si la saisie est valide. */
export function raisonRefusSaisieDevis(saisie: SaisieDevis): string | null {
  const erreurs = erreursSaisieDevis(saisie);
  for (const champ of CHAMPS_SAISIE_DEVIS) {
    const message = erreurs[champ];
    if (message) {
      return message;
    }
  }
  return null;
}

function montantValide(valeur: number): boolean {
  return (
    Number.isInteger(valeur) &&
    valeur >= MONTANT_DEVIS_MIN &&
    valeur <= MONTANT_DEVIS_MAX
  );
}

/* ------------------------------------------------------------------ */
/* Historique                                                         */
/* ------------------------------------------------------------------ */

/**
 * Ajoute une ligne à l'historique, en gardant les plus récentes.
 *
 * L'historique est une trace, pas un journal sans fin : quand la borne est
 * atteinte, les lignes les plus anciennes cèdent la place. Une ligne seule plus
 * longue que la borne est tronquée, jamais rejetée — perdre une transition
 * serait pire que perdre sa fin.
 */
export function ajouterLigneHistorique(
  historique: string | null,
  ligne: string
): string {
  const lignePropre = ligne.trim().slice(0, LONGUEUR_HISTORIQUE_DEVIS_MAX);
  const lignes = [...(historique?.split("\n") ?? []), lignePropre].filter(
    (candidate) => candidate.trim().length > 0
  );

  while (lignes.length > 1 && lignes.join("\n").length > LONGUEUR_HISTORIQUE_DEVIS_MAX) {
    lignes.shift();
  }

  return lignes.join("\n");
}

/* ------------------------------------------------------------------ */
/* Filtrage et tri                                                    */
/* ------------------------------------------------------------------ */

/**
 * Filtre la liste, sans réordonner.
 *
 * La recherche ignore accents et casse sur la référence, le client et l'email.
 * Le statut est un filtre exact. Les devis clos restent visibles : un refus
 * est une information commerciale, pas un déchet.
 */
export function filtrerDevis(
  devis: readonly Devis[],
  filtres: FiltresDevis
): Devis[] {
  const recherche = normaliserComparaison(filtres.recherche.trim());

  return devis.filter((fiche) => {
    if (filtres.statut !== null && fiche.statut !== filtres.statut) {
      return false;
    }
    if (recherche.length === 0) {
      return true;
    }

    return [fiche.reference, fiche.clientNom, fiche.clientEmail ?? ""].some(
      (texte) => normaliserComparaison(texte).includes(recherche)
    );
  });
}

/**
 * Trie par dernière modification, puis nom du client.
 *
 * Un devis se travaille par récence : la fiche touchée le plus récemment passe
 * en tête. Le nom départage pour que l'ordre reste stable entre deux visites.
 */
export function trierDevis(devis: readonly Devis[]): Devis[] {
  return [...devis].sort((a, b) => {
    const difference = Date.parse(b.misAJourLe) - Date.parse(a.misAJourLe);
    return difference !== 0
      ? difference
      : a.clientNom.localeCompare(b.clientNom, "fr");
  });
}

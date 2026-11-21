import { schemaSlug } from "@/schemas/base";

import { coder, slugifier } from "./texte";

import type { SaisieSection, SectionMetier } from "@/schemas/section";

/**
 * Règles métier des sections (cahier §15, §16).
 *
 * Elles vivent dans le domaine, hors de l'écran comme hors du dépôt : « cette
 * section peut-elle être publiée ? » doit répondre pareil quel que soit le
 * bouton qui pose la question, et demain quel que soit l'appel réseau qui la
 * pose. Une règle écrite dans un composant n'existe que pour lui ; une règle
 * écrite dans le dépôt n'existerait qu'en validation — donc jamais dans
 * l'interface, qui doit pouvoir expliquer le refus avant l'envoi.
 */

/** Longueurs admises, écrites une fois : le schéma Zod s'y réfère par lecture. */
export const LONGUEUR_NOM_MAX = 80;
export const LONGUEUR_RESUME_MAX = 200;
export const LONGUEUR_DESCRIPTION_MAX = 4000;
export const LONGUEUR_CODE_MAX = 40;
export const LONGUEUR_SLUG_MAX = 60;

/**
 * Identité technique d'une section, dérivée de son nom (cahier §6.1).
 *
 * Le code est unique et stable : il ne suit pas un renommage. Il est donc
 * dérivé une fois, à la création, et jamais recalculé ensuite — sinon un
 * renommage casserait les liens qui s'y appuient.
 */
export function codeDepuisNom(nom: string): string {
  return coder(nom, LONGUEUR_CODE_MAX);
}

/**
 * Adresse d'une section, dérivée de son nom.
 *
 * Elle est proposée, jamais imposée : le formulaire la laisse corriger. Les
 * accents et les majuscules produiraient deux adresses pour la même page —
 * le pire défaut possible pour un contenu public.
 */
export function slugDepuisNom(nom: string): string {
  return slugifier(nom, LONGUEUR_SLUG_MAX);
}

/** Place proposée pour une nouvelle section : après la dernière (cahier §11.3). */
export function ordreSuivant(sections: readonly SectionMetier[]): number {
  return sections.reduce((maximum, section) => Math.max(maximum, section.ordre), -1) + 1;
}

/**
 * Le code technique tient-il la forme attendue ?
 *
 * Le schéma de transport vérifie la même chose sur une donnée entrante ; cette
 * fonction répond pour une saisie en cours, avant l'envoi — l'opérateur doit
 * voir la faute pendant qu'il la corrige, pas après.
 */
export function codeValide(code: unknown): boolean {
  return (
    typeof code === "string" &&
    code.length >= 2 &&
    code.length <= LONGUEUR_CODE_MAX &&
    /^[A-Z0-9]+(?:_[A-Z0-9]+)*$/.test(code)
  );
}

/**
 * Motif de refus du code technique, dans la langue de l'écran.
 *
 * Cet embranchement sert la création seulement : en modification le code est
 * affiché désactivé, précisément parce qu'il ne se change plus.
 */
export function raisonRefusCode(code: string): string | null {
  if (!codeValide(code)) {
    return (
      "Code technique invalide : majuscules, chiffres et underscores simples, " +
      `de 2 à ${LONGUEUR_CODE_MAX} caractères, sans séparateur en tête ni en fin.`
    );
  }
  return null;
}

/**
 * Champs d'une saisie, dans l'ordre où le formulaire les présente.
 *
 * Cet ordre est celui des raisons rendues : quand plusieurs champs sont
 * fautifs, on explique d'abord celui que l'opérateur rencontre en premier.
 */
export const CHAMPS_SAISIE = ["nom", "slug", "resume", "description", "ordre"] as const;

export type ChampSaisie = (typeof CHAMPS_SAISIE)[number];

/**
 * Erreurs de saisie, champ par champ.
 *
 * Le formulaire les affiche sous le champ concerné ; le dépôt, lui, a besoin
 * d'une phrase unique pour une réponse d'erreur. Les deux dérivent d'ici : une
 * règle écrite deux fois finit toujours par diverger, et l'opérateur se
 * verrait refuser par le service ce que son formulaire avait accepté.
 */
export function erreursSaisie(saisie: SaisieSection): Partial<Record<ChampSaisie, string>> {
  const erreurs: Partial<Record<ChampSaisie, string>> = {};
  const nom = saisie.nom.trim();

  if (nom.length === 0) {
    erreurs.nom = "Renseignez un nom : c'est ce que le site public affichera.";
  } else if (nom.length < 2) {
    erreurs.nom = "Le nom doit comporter au moins deux caractères.";
  } else if (nom.length > LONGUEUR_NOM_MAX) {
    erreurs.nom = `Le nom ne peut pas dépasser ${LONGUEUR_NOM_MAX} caractères.`;
  }

  if (!slugValide(saisie.slug)) {
    erreurs.slug =
      "Corrigez l'adresse : minuscules, chiffres et tirets simples (ex. menuiserie-interieure).";
  }

  if (saisie.resume !== null) {
    if (saisie.resume.trim().length === 0) {
      erreurs.resume = "Le résumé est vide : écrivez une phrase, ou effacez-le.";
    } else if (saisie.resume.length > LONGUEUR_RESUME_MAX) {
      erreurs.resume = `Le résumé ne peut pas dépasser ${LONGUEUR_RESUME_MAX} caractères.`;
    }
  }

  if (saisie.description !== null && saisie.description.length > LONGUEUR_DESCRIPTION_MAX) {
    erreurs.description = `La description ne peut pas dépasser ${LONGUEUR_DESCRIPTION_MAX} caractères.`;
  }

  if (!Number.isInteger(saisie.ordre) || saisie.ordre < 0) {
    erreurs.ordre = "L'ordre doit être un entier positif ou zéro.";
  }

  return erreurs;
}

/**
 * Motif de refus d'une saisie, dans la langue de l'écran.
 *
 * Une seule raison à la fois : c'est la forme attendue par une réponse
 * d'erreur, et en afficher trois ferait croire qu'il suffit d'en corriger une.
 */
export function raisonRefusSaisie(saisie: SaisieSection): string | null {
  const erreurs = erreursSaisie(saisie);
  for (const champ of CHAMPS_SAISIE) {
    const message = erreurs[champ];
    if (message) {
      return message;
    }
  }
  return null;
}

/**
 * Un slug tient-il dans une URL ?
 *
 * Le schéma de validation le vérifie déjà pour les données entrantes ; cette
 * fonction répond à la même question pour une saisie en cours et pour un
 * état ancien. Les deux chemins partagent le motif, donc la même vérité.
 */
export function slugValide(slug: unknown): boolean {
  return typeof slug === "string" && schemaSlug.safeParse(slug).success;
}

/**
 * Motif de refus, dans la langue de l'écran. Une seule raison à la fois : en
 * afficher trois à la fois ferait croire qu'il suffit d'en corriger une.
 */
export function raisonRefusPublication(section: SectionMetier): string | null {
  if (section.supprimeLe) {
    return "Cette section est archivée. Restaurez-la avant de la publier.";
  }
  if (section.nom.trim().length === 0) {
    return "Renseignez un nom : une section publiée sans nom n'a pas d'adresse lisible.";
  }
  if (!slugValide(section.slug)) {
    return "Corrigez le slug : minuscules, chiffres et tirets simples uniquement.";
  }
  if (section.code.trim().length === 0) {
    return "Renseignez le code technique : il identifie la section dans les données.";
  }
  return null;
}

/** Vrai si la section remplit toutes les conditions de publication. */
export function peutPublierSection(section: SectionMetier): boolean {
  return raisonRefusPublication(section) === null;
}

/**
 * L'ordre demandé est-il exploitable ?
 *
 * Le contrat de réordonnancement reçoit l'ordre **complet** (§11.3) : le
 * serveur réécrit toutes les positions dans une transaction. Un ordre
 * partiel laisserait deux sections à la même place et aucune à la fin — un
 * état que personne ne peut corriger depuis l'interface. On refuse donc, et
 * on dit pourquoi.
 */
export function ordreEstComplet(ordre: readonly string[], connus: readonly string[]): boolean {
  if (ordre.length !== connus.length) {
    return false;
  }
  const vus = new Set(ordre);
  if (vus.size !== ordre.length) {
    return false;
  }
  return connus.every((identifiant) => vus.has(identifiant));
}

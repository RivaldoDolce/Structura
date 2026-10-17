import { schemaSlug } from "@/schemas/base";

import type { SectionMetier } from "@/schemas/section";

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

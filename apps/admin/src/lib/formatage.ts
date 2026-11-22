/**
 * Formatage des données affichées dans le back-office.
 *
 * Règle d'affichage : une valeur absente ou illisible devient « — ».
 * Jamais `null`, jamais `NaN`, jamais `N/A` : un opérateur qui lit un écran
 * doit pouvoir faire confiance à chaque caractère qui s'y trouve.
 */

/** Fuseau de l'entreprise : les dates affichées sont celles des équipes. */
const FUSEAU_HORAIRE = "Africa/Douala";

/** Tiret cadratin des valeurs absentes — distinct du tiret d'union. */
export const VALEUR_ABSENTE = "—";

const formateurDate = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: FUSEAU_HORAIRE,
});

const formateurDateHeure = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: FUSEAU_HORAIRE,
});

/** Date ISO → `JJ/MM/AAAA`, ou « — » si la valeur est absente ou illisible. */
export function formatDate(valeur?: string | null): string {
  if (!valeur) {
    return VALEUR_ABSENTE;
  }
  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) {
    return VALEUR_ABSENTE;
  }
  return formateurDate.format(date);
}

/** Date et heure ISO → `JJ/MM/AAAA HH:MM`, pour les journaux d’audit. */
export function formatDateHeure(valeur?: string | null): string {
  if (!valeur) {
    return VALEUR_ABSENTE;
  }
  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) {
    return VALEUR_ABSENTE;
  }
  return formateurDateHeure.format(date);
}

const MINUTE = 60_000;
const HEURE = 60 * MINUTE;
const JOUR = 24 * HEURE;
const SEMAINE = 7 * JOUR;

/**
 * Ancienneté reformulée en clair pour les journaux d'activité :
 * « à l'instant », « il y a 12 min », puis la date au-delà d'une semaine,
 * où un compteur de jours perd son utilité.
 */
export function formatDateRelative(
  valeur: string | null | undefined,
  depuis: Date = new Date()
): string {
  if (!valeur) {
    return VALEUR_ABSENTE;
  }
  const date = new Date(valeur);
  if (Number.isNaN(date.getTime())) {
    return VALEUR_ABSENTE;
  }

  const age = depuis.getTime() - date.getTime();
  if (age < 0 || age < MINUTE) {
    return "à l'instant";
  }
  if (age < HEURE) {
    return `il y a ${Math.floor(age / MINUTE)} min`;
  }
  if (age < JOUR) {
    return `il y a ${Math.floor(age / HEURE)} h`;
  }
  if (age < SEMAINE) {
    return `il y a ${Math.floor(age / JOUR)} j`;
  }
  return formatDate(valeur);
}

const formateurNombre = new Intl.NumberFormat("fr-FR");

/** Nombre aligné (effectifs, montants) — groupé, jamais en notation scientifique. */
export function formatNombre(valeur: number): string {
  if (!Number.isFinite(valeur)) {
    return VALEUR_ABSENTE;
  }
  return formateurNombre.format(valeur);
}

const formateurFcfa = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/**
 * Prix du catalogue, en FCFA.
 *
 * Le franc CFA ne porte pas de décimale : un montant négatif ou illisible est
 * refusé plutôt qu'affiché, pour qu'un prix ne puisse jamais ressembler à une
 * remise. L'espace insécable produit par `Intl` est conservé — il empêche le
 * montant et sa devise d'être coupés sur deux lignes.
 */
export function formatFcfa(valeur: number): string {
  if (!Number.isFinite(valeur) || valeur < 0) {
    return VALEUR_ABSENTE;
  }
  return `${formateurFcfa.format(valeur)} FCFA`;
}

/** Initiales de l'avatar : une lettre de chaque partie, sans particule ni trait d'union. */
export function initiales(prenom?: string | null, nom?: string | null): string {
  const premiere = premiereLettre(prenom);
  const seconde = premiereLettre(nom);
  return premiere + seconde || "?";
}

function premiereLettre(partie?: string | null): string {
  return (partie ?? "").trim().charAt(0).toLocaleUpperCase("fr-FR");
}

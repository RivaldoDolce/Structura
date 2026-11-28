import { normaliserComparaison } from "./texte";

import type {
  Chantier,
  DepenseChantier,
  FiltresChantiers,
  Tache,
} from "@/schemas/chantier";

/**
 * Règles métier des chantiers (cahier §27).
 *
 * Un chantier n’est pas un contenu éditorial : c’est une opération datée, avec
 * une phase, un avancement, des tâches et une comptabilité. Les phases avancent
 * d’un cran à la fois ; l’avancement reste dans les bornes de sa phase ; une
 * tâche ne change de statut que par une transition explicite. Ces règles sont
 * pures pour que l’écran, le dépôt mock et le futur service les partagent.
 */

/* ------------------------------------------------------------------ */
/* Limites                                                            */
/* ------------------------------------------------------------------ */

export const LONGUEUR_REFERENCE_CHANTIER_MAX = 40;
export const LONGUEUR_TITRE_CHANTIER_MAX = 160;
export const LONGUEUR_CLIENT_CHANTIER_MAX = 120;
export const LONGUEUR_EMAIL_CHANTIER_MAX = 120;
export const LONGUEUR_LOCALISATION_CHANTIER_MAX = 160;
export const LONGUEUR_TYPE_PROJET_MAX = 80;
export const LONGUEUR_TITRE_TACHE_MAX = 160;
export const LONGUEUR_DESCRIPTION_TACHE_MAX = 2_000;
export const LONGUEUR_ASSIGNE_TACHE_MAX = 120;
export const LONGUEUR_TITRE_JOURNAL_MAX = 160;
export const LONGUEUR_CONTENU_JOURNAL_MAX = 5_000;
export const LONGUEUR_LIBELLE_DEPENSE_MAX = 160;
export const LONGUEUR_JUSTIFICATIF_MAX = 500;
export const LONGUEUR_NOTES_MAX = 1_000;

export const MONTANT_DEPENSE_MAX = 999_999_999_999;

const MOTIF_DATE_JOUR = /^\d{4}-\d{2}-\d{2}$/;

/* ------------------------------------------------------------------ */
/* Dates                                                              */
/* ------------------------------------------------------------------ */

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

/** Vrai si l’URL est un justificatif affichable, jamais un schéma exécutable. */
export function urlJustificatifValide(valeur: unknown): boolean {
  if (typeof valeur !== "string" || valeur.length > LONGUEUR_JUSTIFICATIF_MAX) {
    return false;
  }
  try {
    const url = new URL(valeur);
    return url.protocol === "https:" && url.hostname.length > 0;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Phases                                                             */
/* ------------------------------------------------------------------ */

/** Ordre de construction du modèle Prisma `PhaseChantier`. */
export const PHASES_CHANTIER = [
  "ETUDE",
  "FONDATIONS",
  "ELEVATION",
  "CHARPENTE",
  "COUVERTURE",
  "INSTALLATIONS",
  "FINITIONS",
  "LIVRAISON",
] as const;

export type PhaseChantier = (typeof PHASES_CHANTIER)[number];

export const LIBELLES_PHASES_CHANTIER: Record<PhaseChantier, string> = {
  ETUDE: "Étude",
  FONDATIONS: "Fondations",
  ELEVATION: "Élévation",
  CHARPENTE: "Charpente",
  COUVERTURE: "Couverture",
  INSTALLATIONS: "Installations",
  FINITIONS: "Finitions",
  LIVRAISON: "Livraison",
};

export const RANGS_PHASES_CHANTIER: Record<PhaseChantier, number> =
  Object.fromEntries(
    PHASES_CHANTIER.map((phase, index) => [phase, index])
  ) as Record<PhaseChantier, number>;

/**
 * Bornes d’avancement par phase.
 *
 * Une phase ne peut pas afficher 90 % si les finitions ne sont pas commencées :
 * le pourcentage et la phase se contrediraient. Les bornes se touchent pour
 * qu’un passage de phase ne fasse jamais reculer l’avancement.
 */
export const BORNES_AVANCEMENT: Record<
  PhaseChantier,
  { min: number; max: number }
> = {
  ETUDE: { min: 0, max: 10 },
  FONDATIONS: { min: 10, max: 25 },
  ELEVATION: { min: 25, max: 45 },
  CHARPENTE: { min: 45, max: 60 },
  COUVERTURE: { min: 60, max: 70 },
  INSTALLATIONS: { min: 70, max: 85 },
  FINITIONS: { min: 85, max: 100 },
  LIVRAISON: { min: 100, max: 100 },
};

export function phaseSuivante(phase: PhaseChantier): PhaseChantier | null {
  const index = RANGS_PHASES_CHANTIER[phase];
  return PHASES_CHANTIER[index + 1] ?? null;
}

export function phasePrecedente(phase: PhaseChantier): PhaseChantier | null {
  const index = RANGS_PHASES_CHANTIER[phase];
  return index > 0 ? PHASES_CHANTIER[index - 1]! : null;
}

/** Vrai si l’avancement est un entier compris dans les bornes de la phase. */
export function avancementValidePourPhase(
  phase: PhaseChantier,
  avancement: number
): boolean {
  const bornes = BORNES_AVANCEMENT[phase];
  return (
    Number.isInteger(avancement) &&
    avancement >= bornes.min &&
    avancement <= bornes.max
  );
}

/**
 * Ramène un avancement dans les bornes d’une phase.
 *
 * Utilisé quand une phase change : avancer relève l’avancement au minimum de
 * la nouvelle phase, reculer le ramène à son maximum. L’opérateur ne se
 * retrouve jamais avec un dossier incohérent après un clic.
 */
export function avancementAjuste(
  phase: PhaseChantier,
  avancement: number
): number {
  const bornes = BORNES_AVANCEMENT[phase];
  return Math.min(bornes.max, Math.max(bornes.min, Math.trunc(avancement)));
}

/** Motif de refus d’un avancement, ou `null` s’il est acceptable. */
export function raisonRefusAvancement(
  phase: PhaseChantier,
  avancement: number
): string | null {
  if (!Number.isInteger(avancement)) {
    return "L’avancement doit être un nombre entier.";
  }
  const bornes = BORNES_AVANCEMENT[phase];
  if (avancement < bornes.min || avancement > bornes.max) {
    return (
      `Pour la phase « ${LIBELLES_PHASES_CHANTIER[phase]} », l’avancement ` +
      `doit être compris entre ${bornes.min} et ${bornes.max} %.`
    );
  }
  return null;
}

/**
 * Motif de refus d’un changement de phase, ou `null` si le pas est adjacent.
 *
 * On ne saute pas une phase : une charpente posée sans élévation est une
 * incohérence de dossier, pas un raccourci. `LIVRAISON` est terminale.
 */
export function raisonRefusChangementPhase(
  depuis: PhaseChantier,
  vers: PhaseChantier
): string | null {
  if (depuis === "LIVRAISON") {
    return "Ce chantier est livré : sa phase ne change plus.";
  }
  if (
    vers !== phaseSuivante(depuis) &&
    vers !== phasePrecedente(depuis)
  ) {
    return "Une phase ne se saute pas : avancez ou reculez d’un seul cran.";
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Tâches                                                             */
/* ------------------------------------------------------------------ */

export const STATUTS_TACHE = [
  "A_FAIRE",
  "EN_COURS",
  "EN_ATTENTE",
  "TERMINEE",
  "ANNULEE",
] as const;

export type StatutTache = (typeof STATUTS_TACHE)[number];

export const LIBELLES_STATUTS_TACHE: Record<StatutTache, string> = {
  A_FAIRE: "À faire",
  EN_COURS: "En cours",
  EN_ATTENTE: "En attente",
  TERMINEE: "Terminée",
  ANNULEE: "Annulée",
};

export const PRIORITES_TACHE = ["BASSE", "NORMALE", "HAUTE", "CRITIQUE"] as const;

export type PrioriteTache = (typeof PRIORITES_TACHE)[number];

export const LIBELLES_PRIORITES_TACHE: Record<PrioriteTache, string> = {
  BASSE: "Basse",
  NORMALE: "Normale",
  HAUTE: "Haute",
  CRITIQUE: "Critique",
};

/**
 * Transitions de tâche.
 *
 * Une tâche peut attendre une livraison et repartir ; une tâche terminée ou
 * annulée est un fait accompli. La réouverture d’une tâche terminée demanderait
 * une règle de gestion absente de ce lot.
 */
export const TRANSITIONS_TACHE: Record<StatutTache, readonly StatutTache[]> = {
  A_FAIRE: ["EN_COURS", "ANNULEE"],
  EN_COURS: ["TERMINEE", "EN_ATTENTE", "ANNULEE"],
  EN_ATTENTE: ["EN_COURS", "ANNULEE"],
  TERMINEE: [],
  ANNULEE: [],
};

export function transitionTacheAutorisee(
  depuis: StatutTache,
  vers: StatutTache
): boolean {
  return TRANSITIONS_TACHE[depuis].includes(vers);
}

/** Motif de refus d’une transition de tâche, ou `null` si elle est permise. */
export function raisonRefusTransitionTache(
  depuis: StatutTache,
  vers: StatutTache
): string | null {
  if (transitionTacheAutorisee(depuis, vers)) {
    return null;
  }
  if (depuis === "TERMINEE") {
    return "Cette tâche est terminée : son statut ne change plus.";
  }
  if (depuis === "ANNULEE") {
    return "Cette tâche est annulée : son statut ne change plus.";
  }
  return (
    `Transition impossible de « ${LIBELLES_STATUTS_TACHE[depuis]} » ` +
    `vers « ${LIBELLES_STATUTS_TACHE[vers]} ».`
  );
}

/** Vrai si la tâche est close et ne se modifie plus. */
export function tacheClose(tache: Pick<Tache, "statut">): boolean {
  return tache.statut === "TERMINEE" || tache.statut === "ANNULEE";
}

/** Motif de refus d’une modification de tâche, ou `null` si elle est ouverte. */
export function raisonRefusModificationTache(
  tache: Pick<Tache, "statut">
): string | null {
  if (tache.statut === "TERMINEE") {
    return "Cette tâche est terminée : elle ne se modifie plus.";
  }
  if (tache.statut === "ANNULEE") {
    return "Cette tâche est annulée : elle ne se modifie plus.";
  }
  return null;
}

export const CHAMPS_SAISIE_TACHE = [
  "titre",
  "description",
  "priorite",
  "dateDebut",
  "dateFin",
  "assigneA",
] as const;

export type ChampSaisieTache = (typeof CHAMPS_SAISIE_TACHE)[number];

export type ErreursSaisieTache = Partial<Record<ChampSaisieTache, string>>;

export function erreursSaisieTache(saisie: {
  titre: string;
  description: string | null;
  priorite: PrioriteTache;
  dateDebut: string | null;
  dateFin: string | null;
  assigneA: string | null;
}): ErreursSaisieTache {
  const erreurs: ErreursSaisieTache = {};
  const titre = saisie.titre.trim();

  if (titre.length === 0) {
    erreurs.titre = "Titre de tâche requis.";
  } else if (titre.length > LONGUEUR_TITRE_TACHE_MAX) {
    erreurs.titre = `Titre limité à ${LONGUEUR_TITRE_TACHE_MAX} caractères.`;
  }

  if (
    saisie.description !== null &&
    saisie.description.length > LONGUEUR_DESCRIPTION_TACHE_MAX
  ) {
    erreurs.description = `Description limitée à ${LONGUEUR_DESCRIPTION_TACHE_MAX} caractères.`;
  }

  if (!PRIORITES_TACHE.includes(saisie.priorite)) {
    erreurs.priorite = "Priorité inconnue.";
  }

  if (saisie.dateDebut !== null && !dateJourValide(saisie.dateDebut)) {
    erreurs.dateDebut = "Date de début invalide (AAAA-MM-JJ).";
  }
  if (saisie.dateFin !== null && !dateJourValide(saisie.dateFin)) {
    erreurs.dateFin = "Date de fin invalide (AAAA-MM-JJ).";
  }
  if (
    saisie.dateDebut !== null &&
    saisie.dateFin !== null &&
    dateJourValide(saisie.dateDebut) &&
    dateJourValide(saisie.dateFin) &&
    saisie.dateFin < saisie.dateDebut
  ) {
    erreurs.dateFin = "La fin ne peut pas précéder le début.";
  }

  if (
    saisie.assigneA !== null &&
    saisie.assigneA.length > LONGUEUR_ASSIGNE_TACHE_MAX
  ) {
    erreurs.assigneA = `Assigné limité à ${LONGUEUR_ASSIGNE_TACHE_MAX} caractères.`;
  }

  return erreurs;
}

/** Motif de refus global d’une saisie de tâche, ou `null` si elle est valide. */
export function raisonRefusSaisieTache(saisie: {
  titre: string;
  description: string | null;
  priorite: PrioriteTache;
  dateDebut: string | null;
  dateFin: string | null;
  assigneA: string | null;
}): string | null {
  const erreurs = erreursSaisieTache(saisie);
  for (const champ of CHAMPS_SAISIE_TACHE) {
    const message = erreurs[champ];
    if (message) {
      return message;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Journal et dépenses                                                */
/* ------------------------------------------------------------------ */

export const CHAMPS_SAISIE_JOURNAL = ["titre", "contenu"] as const;

export type ChampSaisieJournal = (typeof CHAMPS_SAISIE_JOURNAL)[number];

export type ErreursSaisieJournal = Partial<Record<ChampSaisieJournal, string>>;

export function erreursSaisieJournal(saisie: {
  titre: string;
  contenu: string;
}): ErreursSaisieJournal {
  const erreurs: ErreursSaisieJournal = {};
  const titre = saisie.titre.trim();
  const contenu = saisie.contenu.trim();

  if (titre.length === 0) {
    erreurs.titre = "Titre de l’entrée requis.";
  } else if (titre.length > LONGUEUR_TITRE_JOURNAL_MAX) {
    erreurs.titre = `Titre limité à ${LONGUEUR_TITRE_JOURNAL_MAX} caractères.`;
  }

  if (contenu.length === 0) {
    erreurs.contenu = "Contenu de l’entrée requis.";
  } else if (contenu.length > LONGUEUR_CONTENU_JOURNAL_MAX) {
    erreurs.contenu = `Contenu limité à ${LONGUEUR_CONTENU_JOURNAL_MAX} caractères.`;
  }

  return erreurs;
}

/** Motif de refus global d’une entrée de journal, ou `null` si elle est valide. */
export function raisonRefusSaisieJournal(saisie: {
  titre: string;
  contenu: string;
}): string | null {
  const erreurs = erreursSaisieJournal(saisie);
  return erreurs.titre ?? erreurs.contenu ?? null;
}

export const CATEGORIES_DEPENSE = [
  "MATERIAUX",
  "MAIN_OEUVRE",
  "LOCATION",
  "TRANSPORT",
  "DIVERS",
] as const;

export type CategorieDepense = (typeof CATEGORIES_DEPENSE)[number];

export const LIBELLES_CATEGORIES_DEPENSE: Record<CategorieDepense, string> = {
  MATERIAUX: "Matériaux",
  MAIN_OEUVRE: "Main-d’œuvre",
  LOCATION: "Location",
  TRANSPORT: "Transport",
  DIVERS: "Divers",
};

export const CHAMPS_SAISIE_DEPENSE = [
  "libelle",
  "montantFcfa",
  "categorie",
  "dateDepense",
  "justificatifUrl",
] as const;

export type ChampSaisieDepense = (typeof CHAMPS_SAISIE_DEPENSE)[number];

export type ErreursSaisieDepense = Partial<Record<ChampSaisieDepense, string>>;

export function erreursSaisieDepense(saisie: {
  libelle: string;
  montantFcfa: number;
  categorie: CategorieDepense;
  dateDepense: string;
  justificatifUrl: string | null;
}): ErreursSaisieDepense {
  const erreurs: ErreursSaisieDepense = {};
  const libelle = saisie.libelle.trim();

  if (libelle.length === 0) {
    erreurs.libelle = "Libellé de dépense requis.";
  } else if (libelle.length > LONGUEUR_LIBELLE_DEPENSE_MAX) {
    erreurs.libelle = `Libellé limité à ${LONGUEUR_LIBELLE_DEPENSE_MAX} caractères.`;
  }

  if (
    !Number.isInteger(saisie.montantFcfa) ||
    saisie.montantFcfa <= 0 ||
    saisie.montantFcfa > MONTANT_DEPENSE_MAX
  ) {
    erreurs.montantFcfa = "Montant entier strictement positif attendu.";
  }

  if (!CATEGORIES_DEPENSE.includes(saisie.categorie)) {
    erreurs.categorie = "Catégorie inconnue.";
  }

  if (!dateJourValide(saisie.dateDepense)) {
    erreurs.dateDepense = "Date de dépense invalide (AAAA-MM-JJ).";
  }

  if (
    saisie.justificatifUrl !== null &&
    !urlJustificatifValide(saisie.justificatifUrl)
  ) {
    erreurs.justificatifUrl = "Justificatif HTTPS requis.";
  }

  return erreurs;
}

/** Motif de refus global d’une dépense, ou `null` si elle est valide. */
export function raisonRefusSaisieDepense(saisie: {
  libelle: string;
  montantFcfa: number;
  categorie: CategorieDepense;
  dateDepense: string;
  justificatifUrl: string | null;
}): string | null {
  const erreurs = erreursSaisieDepense(saisie);
  for (const champ of CHAMPS_SAISIE_DEPENSE) {
    const message = erreurs[champ];
    if (message) {
      return message;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Sous-dossiers opérationnels                                        */
/* ------------------------------------------------------------------ */

export const STATUTS_APPRO = [
  "EN_ATTENTE",
  "VALIDEE",
  "REFUSEE",
  "COMMANDEE",
  "RECUE",
] as const;

export type StatutAppro = (typeof STATUTS_APPRO)[number];

export const LIBELLES_STATUTS_APPRO: Record<StatutAppro, string> = {
  EN_ATTENTE: "En attente",
  VALIDEE: "Validée",
  REFUSEE: "Refusée",
  COMMANDEE: "Commandée",
  RECUE: "Reçue",
};

export const STATUTS_RAPPORT = ["BROUILLON", "PUBLIE", "VERROUILLE"] as const;

export type StatutRapport = (typeof STATUTS_RAPPORT)[number];

export const LIBELLES_STATUTS_RAPPORT: Record<StatutRapport, string> = {
  BROUILLON: "Brouillon",
  PUBLIE: "Publié",
  VERROUILLE: "Verrouillé",
};

export const GRAVITES_HSE = ["MINEURE", "MODEREE", "GRAVE", "CRITIQUE"] as const;

export type GraviteHSE = (typeof GRAVITES_HSE)[number];

export const LIBELLES_GRAVITES_HSE: Record<GraviteHSE, string> = {
  MINEURE: "Mineure",
  MODEREE: "Modérée",
  GRAVE: "Grave",
  CRITIQUE: "Critique",
};

/* ------------------------------------------------------------------ */
/* Synthèse et filtrage                                               */
/* ------------------------------------------------------------------ */

/** Total des dépenses enregistrées sur un chantier. */
export function totalDepenses(
  depenses: readonly Pick<DepenseChantier, "montantFcfa">[]
): number {
  return depenses.reduce((total, depense) => total + depense.montantFcfa, 0);
}

/** Tâches en retard : échéance passée et statut encore ouvert. */
export function tachesEnRetard(
  taches: readonly Pick<Tache, "dateFin" | "statut">[],
  aujourdHui: string
): number {
  return taches.filter(
    (tache) =>
      tache.dateFin !== null &&
      tache.dateFin < aujourdHui &&
      tache.statut !== "TERMINEE" &&
      tache.statut !== "ANNULEE"
  ).length;
}

/** Taux d’achèvement des tâches, arrondi à l’entier. */
export function tauxCompletionTaches(
  taches: readonly Pick<Tache, "statut">[]
): number {
  const actives = taches.filter((tache) => tache.statut !== "ANNULEE");
  if (actives.length === 0) {
    return 0;
  }
  const terminees = actives.filter((tache) => tache.statut === "TERMINEE").length;
  return Math.round((terminees / actives.length) * 100);
}

/** Filtre les chantiers sans les réordonner. */
export function filtrerChantiers(
  chantiers: readonly Chantier[],
  filtres: FiltresChantiers
): Chantier[] {
  const recherche = normaliserComparaison(filtres.recherche.trim());

  return chantiers.filter((chantier) => {
    if (filtres.phase !== null && chantier.phase !== filtres.phase) {
      return false;
    }
    if (recherche.length === 0) {
      return true;
    }
    return [
      chantier.reference,
      chantier.titre,
      chantier.clientNom,
      chantier.localisation,
    ].some((texte) => normaliserComparaison(texte).includes(recherche));
  });
}

/**
 * Trie les chantiers par avancement de phase, puis par récence.
 *
 * Les chantiers livrés ferment la marche : la supervision regarde d’abord ce
 * qui est en cours, pas ce qui est terminé.
 */
export function trierChantiers(chantiers: readonly Chantier[]): Chantier[] {
  return [...chantiers].sort((a, b) => {
    const rang = RANGS_PHASES_CHANTIER[a.phase] - RANGS_PHASES_CHANTIER[b.phase];
    if (rang !== 0) {
      return rang;
    }
    return Date.parse(b.misAJourLe) - Date.parse(a.misAJourLe);
  });
}

/** Trie les tâches par ordre d’exécution, puis par échéance. */
export function trierTaches(taches: readonly Tache[]): Tache[] {
  return [...taches].sort((a, b) => {
    if (a.ordre !== b.ordre) {
      return a.ordre - b.ordre;
    }
    const finA = a.dateFin ?? "9999-12-31";
    const finB = b.dateFin ?? "9999-12-31";
    return finA.localeCompare(finB, "fr");
  });
}

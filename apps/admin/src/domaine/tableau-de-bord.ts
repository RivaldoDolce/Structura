import { LIBELLES_PHASES_CHANTIER, PHASES_CHANTIER } from "./chantiers";

import type { Compteurs, PointSerie, SegmentRepartition } from "@/schemas/admin";
import type { EvenementAudit } from "@/schemas/activite";
import type { PhaseChantier } from "./chantiers";

/**
 * Projections du tableau de bord (cahier §14.1).
 *
 * Trois séries, une seule règle : elles sont **calculées** à partir de ce que
 * les dépôts savent déjà. Un chiffre de graphique recopié dans un fixture peut
 * contredire la liste qu'il prétend résumer, et c'est le graphique qu'on croit,
 * parce qu'il est plus grand que le tableau.
 *
 * Le domaine reçoit `maintenant` en paramètre : les tests sont déterministes et
 * la fenêtre de douze semaines ne dépend d'aucune horloge cachée.
 */

const SEMAINES = 12;
const JOUR_MS = 86_400_000;
const SEMAINE_MS = 7 * JOUR_MS;

/** Timestamp UTC du lundi qui précède ou contient la date donnée. */
function lundiDe(date: Date): number {
  const minuit = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const decalage = (new Date(minuit).getUTCDay() + 6) % 7; // lundi = 0
  return minuit - decalage * JOUR_MS;
}

/** Libellé court d'un lundi de semaine : « 21/09 ». */
function libelleSemaine(instant: number): string {
  const date = new Date(instant);
  const jour = String(date.getUTCDate()).padStart(2, "0");
  const mois = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${jour}/${mois}`;
}

/**
 * Publications par semaine, sur les douze dernières, dans l'ordre chronologique.
 *
 * Seules les actions `PUBLISH` comptent : un `LOGIN` ou un `UPDATE` n'est pas
 * une publication, et une série qui mélangerait les deux ne mesurerait plus le
 * travail éditorial mais la présence humaine.
 *
 * Les semaines vides restent dans la série. Une série qui ne montre que les
 * semaines pleines invente un rythme : la barre à zéro est une information.
 */
export function seriePublications(
  evenements: readonly EvenementAudit[],
  maintenant: Date
): PointSerie[] {
  const lundiCourant = lundiDe(maintenant);
  const compteurs = new Array<number>(SEMAINES).fill(0);

  for (const evenement of evenements) {
    if (evenement.action !== "PUBLISH") {
      continue;
    }
    const indice = Math.round((lundiCourant - lundiDe(new Date(evenement.creeLe))) / SEMAINE_MS);
    const position = SEMAINES - 1 - indice;
    if (indice < 0 || indice >= SEMAINES) {
      continue; // semaine future (horloge désynchronisée) ou hors fenêtre
    }
    compteurs[position] = (compteurs[position] ?? 0) + 1;
  }

  return compteurs.map((valeur, position) => ({
    libelle: libelleSemaine(lundiCourant - (SEMAINES - 1 - position) * SEMAINE_MS),
    valeur,
  }));
}

/** Nombres de chaque étape de la transformation commerciale. */
export interface EtapesPipeline {
  leads: number;
  devis: number;
  commandes: number;
  chantiers: number;
}

/**
 * Pipeline, dans l'ordre où une demande devient une affaire.
 *
 * Les quatre étapes sont toujours rendues, même à zéro : un pipeline amputé de
 * son étape vide ressemble à une étape réussie.
 */
export function segmentsPipeline(nombres: EtapesPipeline): SegmentRepartition[] {
  return [
    { id: "leads", libelle: "Leads", valeur: nombres.leads },
    { id: "devis", libelle: "Devis", valeur: nombres.devis },
    { id: "commandes", libelle: "Commandes", valeur: nombres.commandes },
    { id: "chantiers", libelle: "Chantiers", valeur: nombres.chantiers },
  ];
}

/**
 * Charge d'exécution répartie par phase, dans l'ordre de construction.
 *
 * Une phase sans chantier est omise : huit barres dont sept à zéro ne comparent
 * rien, elles remplissent un panneau.
 */
export function repartitionParPhase(
  chantiers: readonly { phase: PhaseChantier }[]
): SegmentRepartition[] {
  const comptes = new Map<PhaseChantier, number>();
  for (const chantier of chantiers) {
    comptes.set(chantier.phase, (comptes.get(chantier.phase) ?? 0) + 1);
  }

  return PHASES_CHANTIER.filter((phase) => comptes.has(phase)).map((phase) => ({
    id: phase,
    libelle: LIBELLES_PHASES_CHANTIER[phase],
    valeur: comptes.get(phase)!,
  }));
}

/** Statuts de devis qui attendent encore une décision. */
const DEVIS_A_TRAITER = new Set(["RECU", "QUALIFIE", "EN_COURS"]);

/** Sources d'un compteur du rail de mesures. */
export interface SourcesCompteurs {
  leads: readonly { statut: string }[];
  devis: readonly { statut: string }[];
  commandes: readonly { statut: string }[];
  contenus: readonly { statut: string }[];
}

/**
 * Les quatre chiffres du rail, comptés sur les mêmes lignes que les listes.
 *
 * « Leads nouveaux » doit être le nombre de lignes que l'écran des leads rend
 * sous ce filtre. Un compteur stocké, lui, vieillit : la fiche créée dix
 * minutes après le dernier instantané du fixture reste invisible, et le
 * tableau de bord devient un chiffre d'il y a une heure.
 */
export function compteursMetier(sources: SourcesCompteurs): Compteurs {
  return {
    leadsNouveaux: sources.leads.filter((lead) => lead.statut === "NOUVEAU").length,
    devisATraiter: sources.devis.filter((devis) => DEVIS_A_TRAITER.has(devis.statut)).length,
    commandesEnAttente: sources.commandes.filter(
      (commande) => commande.statut === "EN_ATTENTE"
    ).length,
    contenusBrouillons: sources.contenus.filter((contenu) => contenu.statut === "BROUILLON")
      .length,
  };
}

/**
 * Instant où s'arrête la fenêtre de douze semaines.
 *
 * Une démo dont le journal s'est tu il y a trois mois rendrait un graphique
 * vide, et un graphique vide sur une démo se lit comme une panne. La fenêtre
 * se termine donc à la dernière publication réelle : l'axe date lui-même les
 * semaines affichées, rien n'est affirmé qui ne soit pas mesuré. En Phase 6,
 * le serveur calculera la fenêtre — ce sera la même fonction, avec `maintenant`
 * pour borne, et l'écran ne verra aucune différence.
 */
export function dernierePublication(
  evenements: readonly EvenementAudit[]
): Date | null {
  let dernier: number | null = null;
  for (const evenement of evenements) {
    if (evenement.action !== "PUBLISH") {
      continue;
    }
    const instant = Date.parse(evenement.creeLe);
    if (!Number.isNaN(instant) && (dernier === null || instant > dernier)) {
      dernier = instant;
    }
  }
  return dernier === null ? null : new Date(dernier);
}

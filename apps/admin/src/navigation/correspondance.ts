import { CHEMIN_ADMIN } from "./chemins";
import { NAVIGATION } from "./table-navigation";

import type { EntreeNavigation, GroupeNavigation, ModuleId } from "@/types/navigation";

/**
 * Quelle entrée de navigation correspond à quel chemin.
 *
 * La sidebar et le fil d'Ariane posent la même question — « où suis-je ? » —
 * et y répondent chacun dans leur coin depuis trop longtemps. Le défaut qui a
 * fait écrire ce module : `/structure/sections/:id/categories` commençait
 * comme `/structure/sections`, donc « Sections » s'éclairait pendant que
 * l'opérateur travaillait dans les catégories d'une section. Un module éclairé
 * à la place d'un autre n'est pas un détail d'affichage : la navigation
 * contredit l'écran.
 *
 * La règle est la **spécificité**, pas l'antériorité :
 * - un segment littéral vaut deux points, un segment paramétré (`:id`) un seul ;
 * - plus le chemin déborde du motif, moins le motif est précis ;
 * - la racine `/` ne matche que la racine exacte — sinon tout le site serait
 *   « accueil ».
 *
 * Une entrée qui possède des écrans imbriqués ailleurs que sous sa propre
 * route le déclare dans `sousRoutes` : c'est une donnée de navigation, pas une
 * règle d'affichage recopiée dans la sidebar.
 */

/** Ce que la navigation sait du chemin courant. */
export interface Correspondance {
  groupe: GroupeNavigation;
  entree: EntreeNavigation;
  /** Segments du chemin non couverts par le motif gagné : `["nouveau"]`, `[:id]`… */
  reste: string[];
}

/** Découpe une route en segments non vides. */
function segments(route: string): string[] {
  return route.split("/").filter((segment) => segment !== "");
}

/**
 * Score de spécificité d'un motif sur un chemin, ou `null` s'il ne matche pas.
 *
 * Le motif peut être plus court que le chemin : un écran imbriqué
 * (`/leads/:id/paiement`) appartient au module qui l'a déclaré. Le débordement
 * est quand même pénalisé, pour qu'un motif précis batte un préfixe glouton.
 */
function noter(motif: string[], chemin: string[]): number | null {
  if (motif.length === 0) {
    return chemin.length === 0 ? 1 : null;
  }
  if (motif.length > chemin.length) {
    return null;
  }

  let score = 0;
  for (let index = 0; index < motif.length; index += 1) {
    const segmentMotif = motif[index]!;
    const segmentChemin = chemin[index]!;
    if (segmentMotif.startsWith(":")) {
      score += 1;
      continue;
    }
    if (segmentMotif !== segmentChemin) {
      return null;
    }
    score += 2;
  }

  return score * 100 - (chemin.length - motif.length);
}

/** Toutes les routes qu'une entrée revendique : la sienne, plus ses imbriquées. */
function motifsDe(entree: EntreeNavigation): string[][] {
  return [entree.route, ...(entree.sousRoutes ?? [])].map(segments);
}

/** Correspondance la plus spécifique pour un chemin, ou `null` hors navigation. */
export function correspondance(cheminCourant: string): Correspondance | null {
  // `/admin/leads/` et `/admin/leads` sont la même page ; le préfixe de base
  // est retiré pour comparer des routes de navigation entre elles.
  const normalise = cheminCourant.replace(/\/+$/, "");
  if (normalise !== CHEMIN_ADMIN && !normalise.startsWith(`${CHEMIN_ADMIN}/`)) {
    return null;
  }
  const chemin = segments(normalise.slice(CHEMIN_ADMIN.length));

  let meilleure: Correspondance | null = null;
  let meilleurScore = Number.NEGATIVE_INFINITY;

  for (const groupe of NAVIGATION) {
    for (const entree of groupe.entrees) {
      for (const motif of motifsDe(entree)) {
        const score = noter(motif, chemin);
        if (score !== null && score > meilleurScore) {
          meilleurScore = score;
          meilleure = { groupe, entree, reste: chemin.slice(motif.length) };
        }
      }
    }
  }

  return meilleure;
}

/** Identifiant de l'entrée à éclairer, ou `null` si le chemin est inconnu. */
export function entreeActive(cheminCourant: string): ModuleId | null {
  return correspondance(cheminCourant)?.entree.id ?? null;
}

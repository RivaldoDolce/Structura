import { TYPES_BATIMENT } from "@/domaine/plan";
import { schemaStatutPublication } from "@/schemas/base";

import type { TypeBatiment } from "@/domaine/plan";
import type { FiltresPlans } from "@/schemas/plan";

/**
 * Filtres de la liste des plans, portés par l'URL.
 *
 * Un filtre qu'on ne peut pas transmettre oblige à rejouer la même sélection à
 * chaque visite : les filtres vivent donc dans l'adresse, et l'écran se contente
 * de les lire et de les réécrire. La lecture est une fonction **totale** — une
 * URL est une entrée hostile (collée, recopiée, retouchée à la main) et ne doit
 * jamais empêcher la page de s'ouvrir. Le filtrage proprement dit reste une
 * fonction du domaine ; ici, on ne fait que traduire une adresse en choix.
 */

/** Longueur maximale d'une recherche dans l'adresse : au-delà, on tronque. */
const RECHERCHE_MAX = 120;

/** Adresse (`location.search`, avec son `?`) → filtres applicables. */
export function lireFiltresPlans(recherche: string): FiltresPlans {
  const parametres = new URLSearchParams(recherche);

  return {
    recherche: lireRecherche(parametres.get("q")),
    type: lireType(parametres.get("type")),
    statut: lireStatut(parametres.get("statut")),
  };
}

/** Filtres → adresse, sans écrire un seul défaut. */
export function ecrireFiltresPlans(filtres: FiltresPlans): string {
  const parametres = new URLSearchParams();
  const recherche = filtres.recherche.trim();

  if (recherche.length > 0) {
    parametres.set("q", recherche);
  }
  if (filtres.type !== null) {
    parametres.set("type", filtres.type);
  }
  if (filtres.statut !== null) {
    parametres.set("statut", filtres.statut);
  }

  const ecrit = parametres.toString();
  return ecrit.length > 0 ? `?${ecrit}` : "";
}

/** Vrai si la sélection courante filtre réellement quelque chose. */
export function filtresPlansActifs(filtres: FiltresPlans): boolean {
  return (
    filtres.recherche.trim().length > 0 || filtres.type !== null || filtres.statut !== null
  );
}

function lireRecherche(valeur: string | null): string {
  return valeur === null ? "" : valeur.slice(0, RECHERCHE_MAX);
}

function lireType(valeur: string | null): TypeBatiment | null {
  if (valeur === null) {
    return null;
  }
  return TYPES_BATIMENT.includes(valeur as TypeBatiment) ? (valeur as TypeBatiment) : null;
}

function lireStatut(valeur: string | null): FiltresPlans["statut"] {
  if (valeur === null) {
    return null;
  }
  const verifie = schemaStatutPublication.safeParse(valeur);
  return verifie.success ? verifie.data : null;
}

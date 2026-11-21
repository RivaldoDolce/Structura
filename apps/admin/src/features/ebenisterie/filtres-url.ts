import { ESSENCES_BOIS } from "@/domaine/ebenisterie";
import { schemaStatutPublication } from "@/schemas/base";

import type { FiltresProduits } from "@/schemas/ebenisterie";

/**
 * Filtres de la liste des produits d'ébénisterie, portés par l'URL.
 *
 * Un filtre qu'on ne peut pas transmettre oblige à rejouer la même sélection à
 * chaque visite : les filtres vivent donc dans l'adresse, et l'écran se contente
 * de les lire et de les réécrire. La lecture est une fonction **totale** — une
 * URL est une entrée hostile et ne doit jamais empêcher la page de s'ouvrir.
 * Le filtrage proprement dit reste une fonction du domaine (`filtrerProduits`).
 */

const RECHERCHE_MAX = 120;

/** Adresse (`location.search`, avec son `?`) → filtres applicables. */
export function lireFiltresProduits(recherche: string): FiltresProduits {
  const parametres = new URLSearchParams(recherche);

  return {
    recherche: lireRecherche(parametres.get("q")),
    essence: lireEssence(parametres.get("essence")),
    statut: lireStatut(parametres.get("statut")),
  };
}

/** Filtres → adresse, sans écrire un seul défaut. */
export function ecrireFiltresProduits(filtres: FiltresProduits): string {
  const parametres = new URLSearchParams();
  const recherche = filtres.recherche.trim();

  if (recherche.length > 0) {
    parametres.set("q", recherche);
  }
  if (filtres.essence !== null) {
    parametres.set("essence", filtres.essence);
  }
  if (filtres.statut !== null) {
    parametres.set("statut", filtres.statut);
  }

  const ecrit = parametres.toString();
  return ecrit.length > 0 ? `?${ecrit}` : "";
}

/** Vrai si la sélection courante filtre réellement quelque chose. */
export function filtresProduitsActifs(filtres: FiltresProduits): boolean {
  return (
    filtres.recherche.trim().length > 0 ||
    filtres.essence !== null ||
    filtres.statut !== null
  );
}

function lireRecherche(valeur: string | null): string {
  return valeur === null ? "" : valeur.slice(0, RECHERCHE_MAX);
}

function lireEssence(valeur: string | null): FiltresProduits["essence"] {
  if (valeur === null) {
    return null;
  }
  return ESSENCES_BOIS.includes(valeur as typeof ESSENCES_BOIS[number])
    ? (valeur as typeof ESSENCES_BOIS[number])
    : null;
}

function lireStatut(valeur: string | null): FiltresProduits["statut"] {
  if (valeur === null) {
    return null;
  }
  const verifie = schemaStatutPublication.safeParse(valeur);
  return verifie.success ? verifie.data : null;
}
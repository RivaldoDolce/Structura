import { STATUTS_DEVIS } from "@/domaine/devis";

import type { StatutDevis } from "@/domaine/devis";
import type { FiltresDevis } from "@/schemas/devis";

/**
 * Filtres de la liste des devis, portés par l'adresse.
 *
 * La lecture est totale : une adresse recopiée ou retouchée ne doit jamais
 * empêcher la page de s'ouvrir. Une valeur inconnue retombe sur « tous » et le
 * filtrage lui-même reste une règle du domaine.
 */
const RECHERCHE_MAX = 120;

export function lireFiltresDevis(recherche: string): FiltresDevis {
  const parametres = new URLSearchParams(recherche);

  return {
    recherche: lireRecherche(parametres.get("q")),
    statut: lireStatut(parametres.get("statut")),
  };
}

export function ecrireFiltresDevis(filtres: FiltresDevis): string {
  const parametres = new URLSearchParams();
  const recherche = filtres.recherche.trim();

  if (recherche.length > 0) {
    parametres.set("q", recherche);
  }
  if (filtres.statut !== null) {
    parametres.set("statut", filtres.statut);
  }

  const ecrit = parametres.toString();
  return ecrit.length > 0 ? `?${ecrit}` : "";
}

export function filtresDevisActifs(filtres: FiltresDevis): boolean {
  return filtres.recherche.trim().length > 0 || filtres.statut !== null;
}

function lireRecherche(valeur: string | null): string {
  return valeur === null ? "" : valeur.slice(0, RECHERCHE_MAX);
}

function lireStatut(valeur: string | null): StatutDevis | null {
  if (valeur === null) {
    return null;
  }
  return STATUTS_DEVIS.includes(valeur as StatutDevis)
    ? (valeur as StatutDevis)
    : null;
}

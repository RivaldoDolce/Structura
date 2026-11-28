import { PHASES_CHANTIER } from "@/domaine/chantiers";

import type { PhaseChantier } from "@/domaine/chantiers";
import type { FiltresChantiers } from "@/schemas/chantier";

/**
 * Filtres de la liste des chantiers, portés par l’adresse.
 *
 * La lecture est totale : une phase inconnue retombe sur « toutes », et une
 * recherche trop longue est tronquée. Une URL retouchée ne casse jamais
 * l’écran de supervision.
 */
const RECHERCHE_MAX = 120;

export function lireFiltresChantiers(recherche: string): FiltresChantiers {
  const parametres = new URLSearchParams(recherche);

  return {
    recherche: lireRecherche(parametres.get("q")),
    phase: lirePhase(parametres.get("phase")),
  };
}

export function ecrireFiltresChantiers(filtres: FiltresChantiers): string {
  const parametres = new URLSearchParams();
  const recherche = filtres.recherche.trim();

  if (recherche.length > 0) {
    parametres.set("q", recherche);
  }
  if (filtres.phase !== null) {
    parametres.set("phase", filtres.phase);
  }

  const ecrit = parametres.toString();
  return ecrit.length > 0 ? `?${ecrit}` : "";
}

export function filtresChantiersActifs(filtres: FiltresChantiers): boolean {
  return filtres.recherche.trim().length > 0 || filtres.phase !== null;
}

function lireRecherche(valeur: string | null): string {
  return valeur === null ? "" : valeur.slice(0, RECHERCHE_MAX);
}

function lirePhase(valeur: string | null): PhaseChantier | null {
  if (valeur === null) {
    return null;
  }
  return PHASES_CHANTIER.includes(valeur as PhaseChantier)
    ? (valeur as PhaseChantier)
    : null;
}

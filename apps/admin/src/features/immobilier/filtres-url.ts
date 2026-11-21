import { TYPES_TRANSACTION } from "@/domaine/immobilier";
import { schemaStatutPublication } from "@/schemas/base";

import type { FiltresBiens } from "@/schemas/immobilier";

const RECHERCHE_MAX = 120;

/** Valeur de filtre « tous » : une chaîne vide se partage dans l'URL. */
export const TOUS = "";

export function lireFiltresBiens(recherche: string): FiltresBiens {
  const parametres = new URLSearchParams(recherche);

  return {
    recherche: lireRecherche(parametres.get("q")),
    type: lireType(parametres.get("type")),
    statut: lireStatut(parametres.get("statut")),
  };
}

export function ecrireFiltresBiens(filtres: FiltresBiens): string {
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

export function filtresBiensActifs(filtres: FiltresBiens): boolean {
  return (
    filtres.recherche.trim().length > 0 ||
    filtres.type !== null ||
    filtres.statut !== null
  );
}

function lireRecherche(valeur: string | null): string {
  return valeur === null ? "" : valeur.slice(0, RECHERCHE_MAX);
}

function lireType(valeur: string | null): FiltresBiens["type"] {
  if (valeur === null) {
    return null;
  }
  return TYPES_TRANSACTION.includes(valeur as typeof TYPES_TRANSACTION[number])
    ? (valeur as typeof TYPES_TRANSACTION[number])
    : null;
}

function lireStatut(valeur: string | null): FiltresBiens["statut"] {
  if (valeur === null) {
    return null;
  }
  const verifie = schemaStatutPublication.safeParse(valeur);
  return verifie.success ? verifie.data : null;
}

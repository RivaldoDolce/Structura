import { SOURCES_LEAD } from "@/domaine/leads";
import { schemaStatutLead } from "@/schemas/leads";

import type { FiltresLeads } from "@/schemas/leads";

/**
 * Filtres de la file de travail, portés par l'adresse.
 *
 * La lecture est totale : une URL recopiée ou retouchée ne doit jamais
 * empêcher la page de s'ouvrir. Une valeur inconnue retombe sur « tous »,
 * jamais sur une erreur. Le filtrage lui-même reste dans le domaine.
 */
const RECHERCHE_MAX = 120;

export function lireFiltresLeads(recherche: string): FiltresLeads {
  const parametres = new URLSearchParams(recherche);

  return {
    recherche: lireRecherche(parametres.get("q")),
    source: lireSource(parametres.get("source")),
    statut: lireStatut(parametres.get("statut")),
  };
}

export function ecrireFiltresLeads(filtres: FiltresLeads): string {
  const parametres = new URLSearchParams();
  const recherche = filtres.recherche.trim();

  if (recherche.length > 0) {
    parametres.set("q", recherche);
  }
  if (filtres.source !== null) {
    parametres.set("source", filtres.source);
  }
  if (filtres.statut !== null) {
    parametres.set("statut", filtres.statut);
  }

  const ecrit = parametres.toString();
  return ecrit.length > 0 ? `?${ecrit}` : "";
}

export function filtresLeadsActifs(filtres: FiltresLeads): boolean {
  return (
    filtres.recherche.trim().length > 0 ||
    filtres.source !== null ||
    filtres.statut !== null
  );
}

function lireRecherche(valeur: string | null): string {
  return valeur === null ? "" : valeur.slice(0, RECHERCHE_MAX);
}

function lireSource(valeur: string | null): FiltresLeads["source"] {
  if (valeur === null) {
    return null;
  }
  return SOURCES_LEAD.includes(valeur as (typeof SOURCES_LEAD)[number])
    ? (valeur as (typeof SOURCES_LEAD)[number])
    : null;
}

function lireStatut(valeur: string | null): FiltresLeads["statut"] {
  if (valeur === null) {
    return null;
  }
  const verifie = schemaStatutLead.safeParse(valeur);
  return verifie.success ? verifie.data : null;
}

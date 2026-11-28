import { LONGUEUR_RECHERCHE_UTILISATEUR_MAX } from "@/domaine/utilisateurs";
import { schemaRole } from "@/schemas/admin";
import { schemaStatutUtilisateur } from "@/schemas/utilisateurs";

import type { FiltresUtilisateurs } from "@/schemas/utilisateurs";

/**
 * Filtres portés par l'adresse.
 *
 * La lecture est totale : une valeur inconnue retombe sur « tous », jamais
 * sur une erreur. Le filtrage reste dans le domaine.
 */

export function lireFiltresUtilisateurs(recherche: string): FiltresUtilisateurs {
  const parametres = new URLSearchParams(recherche);

  return {
    recherche: lireRecherche(parametres.get("q")),
    role: lireRole(parametres.get("role")),
    statut: lireStatut(parametres.get("statut")),
  };
}

export function ecrireFiltresUtilisateurs(filtres: FiltresUtilisateurs): string {
  const parametres = new URLSearchParams();
  const recherche = filtres.recherche.trim();

  if (recherche.length > 0) {
    parametres.set("q", recherche);
  }
  if (filtres.role !== null) {
    parametres.set("role", filtres.role);
  }
  if (filtres.statut !== null) {
    parametres.set("statut", filtres.statut);
  }

  const ecrit = parametres.toString();
  return ecrit.length > 0 ? `?${ecrit}` : "";
}

export function filtresUtilisateursActifs(filtres: FiltresUtilisateurs): boolean {
  return (
    filtres.recherche.trim().length > 0 ||
    filtres.role !== null ||
    filtres.statut !== null
  );
}

function lireRecherche(valeur: string | null): string {
  return valeur === null ? "" : valeur.slice(0, LONGUEUR_RECHERCHE_UTILISATEUR_MAX);
}

function lireRole(valeur: string | null): FiltresUtilisateurs["role"] {
  if (valeur === null) {
    return null;
  }
  const verifie = schemaRole.safeParse(valeur);
  return verifie.success ? verifie.data : null;
}

function lireStatut(valeur: string | null): FiltresUtilisateurs["statut"] {
  if (valeur === null) {
    return null;
  }
  const verifie = schemaStatutUtilisateur.safeParse(valeur);
  return verifie.success ? verifie.data : null;
}

import {
  MOYENS_PAIEMENT,
  STATUTS_COMMANDE,
  STATUTS_PAIEMENT,
  TYPES_COMMANDE,
} from "@/domaine/commerce";

import type { MoyenPaiement, StatutCommande, StatutPaiement, TypeCommande } from "@/domaine/commerce";
import type { FiltresCommandes, FiltresPaiements } from "@/schemas/commerce";

/**
 * Filtres des écrans Commerce, portés par l’adresse.
 *
 * La lecture est totale : une adresse recopiée ou retouchée ne doit jamais
 * empêcher la page de s’ouvrir. Une valeur inconnue retombe sur « tous », et
 * le filtrage lui-même reste une règle pure du domaine.
 */
const RECHERCHE_MAX = 120;

export function lireFiltresCommandes(recherche: string): FiltresCommandes {
  const parametres = new URLSearchParams(recherche);

  return {
    recherche: lireRecherche(parametres.get("q")),
    statut: lireStatutCommande(parametres.get("statut")),
    type: lireTypeCommande(parametres.get("type")),
  };
}

export function ecrireFiltresCommandes(filtres: FiltresCommandes): string {
  const parametres = new URLSearchParams();
  const recherche = filtres.recherche.trim();

  if (recherche.length > 0) {
    parametres.set("q", recherche);
  }
  if (filtres.statut !== null) {
    parametres.set("statut", filtres.statut);
  }
  if (filtres.type !== null) {
    parametres.set("type", filtres.type);
  }

  const ecrit = parametres.toString();
  return ecrit.length > 0 ? `?${ecrit}` : "";
}

export function filtresCommandesActifs(filtres: FiltresCommandes): boolean {
  return (
    filtres.recherche.trim().length > 0 ||
    filtres.statut !== null ||
    filtres.type !== null
  );
}

export function lireFiltresPaiements(recherche: string): FiltresPaiements {
  const parametres = new URLSearchParams(recherche);

  return {
    recherche: lireRecherche(parametres.get("q")),
    statut: lireStatutPaiement(parametres.get("statut")),
    moyen: lireMoyen(parametres.get("moyen")),
  };
}

export function ecrireFiltresPaiements(filtres: FiltresPaiements): string {
  const parametres = new URLSearchParams();
  const recherche = filtres.recherche.trim();

  if (recherche.length > 0) {
    parametres.set("q", recherche);
  }
  if (filtres.statut !== null) {
    parametres.set("statut", filtres.statut);
  }
  if (filtres.moyen !== null) {
    parametres.set("moyen", filtres.moyen);
  }

  const ecrit = parametres.toString();
  return ecrit.length > 0 ? `?${ecrit}` : "";
}

export function filtresPaiementsActifs(filtres: FiltresPaiements): boolean {
  return (
    filtres.recherche.trim().length > 0 ||
    filtres.statut !== null ||
    filtres.moyen !== null
  );
}

function lireRecherche(valeur: string | null): string {
  return valeur === null ? "" : valeur.slice(0, RECHERCHE_MAX);
}

function lireStatutCommande(valeur: string | null): StatutCommande | null {
  if (valeur === null) {
    return null;
  }
  return STATUTS_COMMANDE.includes(valeur as StatutCommande)
    ? (valeur as StatutCommande)
    : null;
}

function lireTypeCommande(valeur: string | null): TypeCommande | null {
  if (valeur === null) {
    return null;
  }
  return TYPES_COMMANDE.includes(valeur as TypeCommande)
    ? (valeur as TypeCommande)
    : null;
}

function lireStatutPaiement(valeur: string | null): StatutPaiement | null {
  if (valeur === null) {
    return null;
  }
  return STATUTS_PAIEMENT.includes(valeur as StatutPaiement)
    ? (valeur as StatutPaiement)
    : null;
}

function lireMoyen(valeur: string | null): MoyenPaiement | null {
  if (valeur === null) {
    return null;
  }
  return MOYENS_PAIEMENT.includes(valeur as MoyenPaiement)
    ? (valeur as MoyenPaiement)
    : null;
}

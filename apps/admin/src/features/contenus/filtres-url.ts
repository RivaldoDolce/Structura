import { schemaIdentifiant, schemaStatutPublication } from "@/schemas/base";
import { schemaTypeContenu } from "@/schemas/contenu";

import type { FiltresContenus } from "@/schemas/contenu";

/**
 * Filtres de la liste, portés par l'URL.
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
export function lireFiltresContenus(recherche: string): FiltresContenus {
  const parametres = new URLSearchParams(recherche);
  const section = lireIdentifiant(parametres.get("section"));
  const categorie = lireIdentifiant(parametres.get("categorie"));

  return {
    recherche: lireRecherche(parametres.get("q")),
    section,
    // Cascade : une catégorie sans section est ignorée. Elle appartient à une
    // section, et l'afficher seule promettrait un filtre que la barre ne saurait
    // pas représenter — ni la liste expliquer.
    categorie: section === null ? null : categorie,
    type: lireType(parametres.get("type")),
    statut: lireStatut(parametres.get("statut")),
  };
}

/** Filtres → adresse, sans écrire un seul défaut. */
export function ecrireFiltresContenus(filtres: FiltresContenus): string {
  const parametres = new URLSearchParams();
  const recherche = filtres.recherche.trim();

  if (recherche.length > 0) {
    parametres.set("q", recherche);
  }
  if (filtres.section !== null) {
    parametres.set("section", filtres.section);
    if (filtres.categorie !== null) {
      parametres.set("categorie", filtres.categorie);
    }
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
export function filtresContenusActifs(filtres: FiltresContenus): boolean {
  return (
    filtres.recherche.trim().length > 0 ||
    filtres.section !== null ||
    filtres.categorie !== null ||
    filtres.type !== null ||
    filtres.statut !== null
  );
}

function lireRecherche(valeur: string | null): string {
  return valeur === null ? "" : valeur.slice(0, RECHERCHE_MAX);
}

function lireIdentifiant(valeur: string | null): string | null {
  if (valeur === null) {
    return null;
  }
  const verifie = schemaIdentifiant.safeParse(valeur);
  return verifie.success ? verifie.data : null;
}

function lireType(valeur: string | null): FiltresContenus["type"] {
  if (valeur === null) {
    return null;
  }
  const verifie = schemaTypeContenu.safeParse(valeur);
  return verifie.success ? verifie.data : null;
}

function lireStatut(valeur: string | null): FiltresContenus["statut"] {
  if (valeur === null) {
    return null;
  }
  const verifie = schemaStatutPublication.safeParse(valeur);
  return verifie.success ? verifie.data : null;
}

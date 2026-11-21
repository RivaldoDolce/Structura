import { schemaDossier } from "@/schemas/media";

import { FILTRES_VIDES } from "@/schemas/media";

import type { FiltresMedias } from "@/schemas/media";

/**
 * Filtres de la grille, portés par l'URL (M4).
 *
 * Un filtre qu'on ne peut pas transmettre oblige à rejouer la même sélection à
 * chaque visite : les filtres vivent donc dans l'adresse, et l'écran se contente
 * de les lire et de les réécrire. La lecture est une fonction **totale** — une
 * URL est une entrée hostile (collée, recopiée, retouchée à la main) et ne doit
 * jamais empêcher la page de s'ouvrir. Le filtrage proprement dit reste une
 * fonction du domaine ; ici, on ne fait que traduire une adresse en choix.
 */

/** Longueur maximale d'une recherche dans l'adresse : au-delà, on lit plus rien. */
const RECHERCHE_MAX = 120;

/** Interrupteur des archives : une valeur absente ou fausse ne montre rien de plus. */
const ARMOIRES = new Set(["1", "true"]);

const NATURES = new Set(["image", "document"]);

/** Adresse (`location.search`, avec son `?`) → filtres affichés. */
export function lireFiltres(recherche: string): FiltresMedias {
  const parametres = new URLSearchParams(recherche);
  return {
    recherche: lireRecherche(parametres.get("q")),
    nature: lireNature(parametres.get("nature")),
    dossier: lireDossier(parametres.get("dossier")),
    archives: lireArchives(parametres.get("archives")),
  };
}

/**
 * Filtres affichés → adresse.
 *
 * Aucun champ vide n'est écrit : une grille non filtrée a une adresse nue, que
 * l'on peut coller dans un message sans transporter une sélection fantôme. La
 * requête produite est relative (`?…`), l'application décide du préfixe.
 */
export function ecrireFiltres(filtres: FiltresMedias): string {
  const parametres = new URLSearchParams();
  if (filtres.recherche.trim().length > 0) {
    parametres.set("q", filtres.recherche);
  }
  if (filtres.nature !== null) {
    parametres.set("nature", filtres.nature);
  }
  if (filtres.dossier !== null) {
    parametres.set("dossier", filtres.dossier);
  }
  if (filtres.archives) {
    parametres.set("archives", "1");
  }
  const ecrit = parametres.toString();
  return ecrit.length > 0 ? `?${ecrit}` : "";
}

/** Vrai si au moins un filtre restreint la grille : condition d'un vide filtré. */
export function filtresActifs(filtres: FiltresMedias): boolean {
  return (
    filtres.recherche.trim().length > 0 ||
    filtres.nature !== null ||
    filtres.dossier !== null ||
    filtres.archives
  );
}

function lireRecherche(valeur: string | null): string {
  return valeur === null ? FILTRES_VIDES.recherche : valeur.slice(0, RECHERCHE_MAX);
}

function lireNature(valeur: string | null): FiltresMedias["nature"] {
  return valeur !== null && NATURES.has(valeur) ? (valeur as FiltresMedias["nature"]) : null;
}

function lireDossier(valeur: string | null): string | null {
  if (valeur === null) {
    return null;
  }
  const verifie = schemaDossier.safeParse(valeur);
  return verifie.success ? verifie.data : null;
}

function lireArchives(valeur: string | null): boolean {
  return valeur !== null && ARMOIRES.has(valeur.toLocaleLowerCase("fr"));
}
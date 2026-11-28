import { LONGUEUR_RECHERCHE_ACTIVITE_MAX } from "@/schemas/activite";
import {
  schemaActionAudit,
  schemaEntiteAudit,
  schemaPeriodeActivite,
} from "@/schemas/activite";

import type { FiltresActivite } from "@/schemas/activite";

/**
 * Filtres du journal portés par l'adresse.
 *
 * Une valeur inconnue retombe sur « tous » : une URL partagée ne doit jamais
 * casser l'écran d'un collègue. La recherche est bornée côté lecture.
 */
export function lireFiltresActivite(recherche: string): FiltresActivite {
  const parametres = new URLSearchParams(recherche);

  return {
    recherche: lireRecherche(parametres.get("q")),
    action: lireEnum(parametres.get("action"), schemaActionAudit),
    entite: lireEnum(parametres.get("entite"), schemaEntiteAudit),
    periode: lireEnum(parametres.get("periode"), schemaPeriodeActivite),
  };
}

export function ecrireFiltresActivite(filtres: FiltresActivite): string {
  const parametres = new URLSearchParams();
  const recherche = filtres.recherche.trim();

  if (recherche.length > 0) {
    parametres.set("q", recherche);
  }
  if (filtres.action !== null) {
    parametres.set("action", filtres.action);
  }
  if (filtres.entite !== null) {
    parametres.set("entite", filtres.entite);
  }
  if (filtres.periode !== null) {
    parametres.set("periode", filtres.periode);
  }

  const ecrit = parametres.toString();
  return ecrit.length > 0 ? `?${ecrit}` : "";
}

export function filtresActiviteActifs(filtres: FiltresActivite): boolean {
  return (
    filtres.recherche.trim().length > 0 ||
    filtres.action !== null ||
    filtres.entite !== null ||
    filtres.periode !== null
  );
}

function lireRecherche(valeur: string | null): string {
  return valeur === null
    ? ""
    : valeur.slice(0, LONGUEUR_RECHERCHE_ACTIVITE_MAX);
}

function lireEnum<T extends string>(
  valeur: string | null,
  schema: { safeParse: (entree: unknown) => { success: true; data: T } | { success: false } }
): T | null {
  if (valeur === null) return null;
  const verifie = schema.safeParse(valeur);
  return verifie.success ? verifie.data : null;
}

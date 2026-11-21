import { erreursSaisieProjet, slugDepuisTitreProjet } from "@/domaine/portfolio";

import type { ErreursSaisieProjet } from "@/domaine/portfolio";
import type { ProjetPortfolio, SaisieProjetPortfolio } from "@/schemas/portfolio";

/**
 * Valeurs du formulaire, entre le DTO et les champs HTML.
 *
 * Le formulaire manipule des chaînes — un `<input>` ne connaît pas les
 * nombres, et un champ vide n'est pas `null` — tandis que le schéma attend des
 * types fermés. Cette couche est la seule à faire la conversion, dans les deux
 * sens, pour que le composant ne réinvente pas la règle à chaque champ.
 *
 * `annee` reste une chaîne jusqu'à la soumission : une année à moitié tapée
 * (« 20 ») ne doit pas devenir un nombre valide par accident.
 */
export interface ValeursFormulaireProjet {
  titre: string;
  slug: string;
  resume: string;
  description: string;
  localisation: string;
  annee: string;
  surface: string;
  sectionId: string;
  categorieId: string;
  couvertureMediaId: string;
  galerie: string[];
  contenusAssocies: string[];
}

export const VALEURS_PROJET_VIDES: ValeursFormulaireProjet = {
  titre: "",
  slug: "",
  resume: "",
  description: "",
  localisation: "",
  annee: "",
  surface: "",
  sectionId: "",
  categorieId: "",
  couvertureMediaId: "",
  galerie: [],
  contenusAssocies: [],
};

/**
 * Valeurs vierges, avec des tableaux neufs.
 *
 * Le formulaire ne modifie jamais son état initial en place, mais deux
 * créations successives ne doivent pas partager le même tableau par accident :
 * une référence oubliée transformerait la seconde saisie en copie de la
 * première.
 */
export function valeursProjetVierges(): ValeursFormulaireProjet {
  return { ...VALEURS_PROJET_VIDES, galerie: [], contenusAssocies: [] };
}

/** DTO → valeurs de formulaire. */
export function valeursDepuisProjet(projet: ProjetPortfolio): ValeursFormulaireProjet {
  return {
    titre: projet.titre,
    slug: projet.slug,
    resume: projet.resume,
    description: projet.description ?? "",
    localisation: projet.localisation,
    annee: projet.annee === null ? "" : String(projet.annee),
    surface: projet.surface ?? "",
    sectionId: projet.sectionId,
    categorieId: projet.categorieId ?? "",
    couvertureMediaId: projet.couvertureMediaId ?? "",
    galerie: [...projet.galerie],
    contenusAssocies: [...projet.contenusAssocies],
  };
}

/**
 * Valeurs de formulaire → saisie du domaine.
 *
 * Les textes facultatifs vides deviennent `null` : le schéma refuse une chaîne
 * vide, qui serait une deuxième façon de dire l'absence. L'année ne devient un
 * nombre que si la chaîne est faite de chiffres ; sinon `NaN` traverse la
 * couche de type et le domaine la refuse avec un message lisible.
 */
export function versSaisieProjet(valeurs: ValeursFormulaireProjet): SaisieProjetPortfolio {
  return {
    titre: valeurs.titre,
    slug: valeurs.slug,
    resume: valeurs.resume,
    description: videEnNull(valeurs.description),
    localisation: valeurs.localisation,
    annee: versAnnee(valeurs.annee),
    surface: videEnNull(valeurs.surface),
    sectionId: valeurs.sectionId,
    categorieId: valeurs.categorieId === "" ? null : valeurs.categorieId,
    couvertureMediaId: valeurs.couvertureMediaId === "" ? null : valeurs.couvertureMediaId,
    galerie: [...valeurs.galerie],
    contenusAssocies: [...valeurs.contenusAssocies],
  };
}

/** Erreurs de la saisie courante, champ par champ. */
export function erreursFormulaireProjet(
  valeurs: ValeursFormulaireProjet
): ErreursSaisieProjet {
  return erreursSaisieProjet(versSaisieProjet(valeurs));
}

/**
 * Adresse proposée à partir du titre.
 *
 * Le formulaire ne l'applique que tant que l'opérateur n'a pas touché le
 * champ : une adresse corrigée à la main ne doit jamais être écrasée par une
 * frappe dans le titre.
 */
export function slugPropose(titre: string): string {
  return slugDepuisTitreProjet(titre);
}

function videEnNull(valeur: string): string | null {
  const texte = valeur.trim();
  return texte.length === 0 ? null : texte;
}

function versAnnee(valeur: string): number | null {
  const texte = valeur.trim();
  if (texte.length === 0) {
    return null;
  }
  if (!/^\d+$/.test(texte)) {
    return Number.NaN;
  }
  return Number(texte);
}

import { codeDepuisNom } from "@/domaine/sections";

import type { SaisieCreationSection, SaisieSection } from "@/schemas/section";

/**
 * Valeurs du formulaire de section, telles que l'opérateur les frappe.
 *
 * Tout est chaîne : un champ numérique vide n'est pas zéro, c'est « pas
 * encore saisi ». La conversion vers la saisie du dépôt vit ici, en pur,
 * pour être testée sans DOM — le rendu ne fait qu'afficher.
 */
export interface ValeursFormulaireSection {
  nom: string;
  slug: string;
  resume: string;
  description: string;
  /** Entier en texte : vide tant que l'opérateur n'a rien saisi. */
  ordre: string;
  afficherDansNavigation: boolean;
}

/** Valeurs d'un formulaire vierge, ordre déjà placé en fin de file. */
export function valeursVierges(ordrePropose: number): ValeursFormulaireSection {
  return {
    nom: "",
    slug: "",
    resume: "",
    description: "",
    ordre: String(ordrePropose),
    afficherDansNavigation: true,
  };
}

/** Valeurs d'un formulaire d'édition, pré-rempli depuis la section lue. */
export function valeursDepuisSection(section: {
  nom: string;
  slug: string;
  resume: string | null;
  description: string | null;
  ordre: number;
  afficherDansNavigation: boolean;
}): ValeursFormulaireSection {
  return {
    nom: section.nom,
    slug: section.slug,
    resume: section.resume ?? "",
    description: section.description ?? "",
    ordre: String(section.ordre),
    afficherDansNavigation: section.afficherDansNavigation,
  };
}

/**
 * Saisie de création depuis les valeurs frappées.
 *
 * Le code est dérivé du nom ici — et non laissé au dépôt — pour que
 * l'opérateur voie l'identité technique avant d'envoyer. Le service reste
 * l'autorité : il revérifie l'unicité, que deux créations concurrentes
 * rendent impossible à garantir côté formulaire.
 */
export function versSaisieCreation(valeurs: ValeursFormulaireSection): SaisieCreationSection {
  return {
    nom: valeurs.nom.trim(),
    code: codeDepuisNom(valeurs.nom),
    slug: valeurs.slug.trim(),
    resume: vider(valeurs.resume),
    description: vider(valeurs.description),
    ordre: Number(valeurs.ordre),
    afficherDansNavigation: valeurs.afficherDansNavigation,
  };
}

/**
 * Saisie de modification depuis les valeurs frappées.
 *
 * Le code n'y figure pas : le type lui-même interdit de changer l'identité
 * technique d'une section, pas une garde ajoutée après coup.
 */
export function versSaisieModification(valeurs: ValeursFormulaireSection): SaisieSection {
  return {
    nom: valeurs.nom.trim(),
    slug: valeurs.slug.trim(),
    resume: vider(valeurs.resume),
    description: vider(valeurs.description),
    ordre: Number(valeurs.ordre),
    afficherDansNavigation: valeurs.afficherDansNavigation,
  };
}

/** Aperçu public vivant : ce que le site affichera, rendu depuis la saisie réelle. */
export interface ApercuSection {
  nom: string;
  slug: string;
  resume: string | null;
  route: string;
  dansNavigation: boolean;
}

export function apercuDepuisValeurs(valeurs: ValeursFormulaireSection): ApercuSection {
  const nom = valeurs.nom.trim();
  const slug = valeurs.slug.trim();
  return {
    nom: nom.length > 0 ? nom : "Sans nom",
    slug,
    resume: vider(valeurs.resume),
    route: slug.length > 0 ? `/${slug}` : "/",
    dansNavigation: valeurs.afficherDansNavigation,
  };
}

/**
 * « Pas de résumé » est un état, « un résumé vide » est une faute.
 * Une chaîne blanche devient donc `null` : le dépôt et le formulaire
 * partagent la même lecture, au lieu de redécider chacun pour soi.
 */
function vider(valeur: string): string | null {
  const rognée = valeur.trim();
  return rognée.length > 0 ? rognée : null;
}

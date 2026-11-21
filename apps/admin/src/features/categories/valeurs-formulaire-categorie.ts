import type { SaisieCategorie, SaisieCreationCategorie } from "@/schemas/categorie";

/**
 * Valeurs du formulaire de catégorie, telles que l'opérateur les frappe.
 *
 * Tout est chaîne : un champ numérique vide n'est pas zéro, c'est « pas
 * encore saisi ». La conversion vers la saisie du dépôt vit ici, en pur,
 * pour être testée sans DOM — le rendu ne fait qu'afficher.
 */
export interface ValeursFormulaireCategorie {
  nom: string;
  slug: string;
  description: string;
  /** Entier en texte : vide tant que l'opérateur n'a rien saisi. */
  ordre: string;
}

/**
 * Où la catégorie sera rattachée — décidé hors du formulaire (parent dans
 * l'URL, section courante), jamais éditable ici. Le formulaire l'affiche
 * parce qu'on ne place jamais un contenu sans savoir où il tombera.
 */
export interface PlacementCategorie {
  sectionId: string;
  parentId: string | null;
  libelleSection: string;
  /** Fil des parents, de la racine au père direct, en noms affichables. */
  cheminParents: string[];
}

/** Valeurs d'un formulaire vierge, ordre déjà placé en fin de fratrie. */
export function valeursViergesCategorie(ordrePropose: number): ValeursFormulaireCategorie {
  return {
    nom: "",
    slug: "",
    description: "",
    ordre: String(ordrePropose),
  };
}

/** Valeurs d'un formulaire d'édition, pré-remplies depuis la catégorie lue. */
export function valeursDepuisCategorie(categorie: {
  nom: string;
  slug: string;
  description: string | null;
  ordre: number;
}): ValeursFormulaireCategorie {
  return {
    nom: categorie.nom,
    slug: categorie.slug,
    description: categorie.description ?? "",
    ordre: String(categorie.ordre),
  };
}

/**
 * Saisie de création depuis les valeurs frappées.
 *
 * L'adresse est dérivée du nom ici — et non laissée au dépôt — pour que
 * l'opérateur voie l'identité technique avant d'envoyer. Le service reste
 * l'autorité sur l'unicité : deux créations concurrentes rendent toute
 * garantie côté formulaire illusoire.
 */
export function versSaisieCreationCategorie(
  valeurs: ValeursFormulaireCategorie,
  placement: PlacementCategorie
): SaisieCreationCategorie {
  return {
    nom: valeurs.nom.trim(),
    slug: valeurs.slug.trim(),
    description: vider(valeurs.description),
    ordre: Number(valeurs.ordre),
    sectionId: placement.sectionId,
    parentId: placement.parentId,
  };
}

/**
 * Saisie de modification depuis les valeurs frappées.
 *
 * Ni section ni parent n'y figurent : le type lui-même interdit de changer
 * la place d'une catégorie depuis ce formulaire — la place se choisit à la
 * création ou par déplacement, pas par glissement de champ.
 */
export function versSaisieModificationCategorie(
  valeurs: ValeursFormulaireCategorie
): SaisieCategorie {
  return {
    nom: valeurs.nom.trim(),
    slug: valeurs.slug.trim(),
    description: vider(valeurs.description),
    ordre: Number(valeurs.ordre),
  };
}

/**
 * « Pas de description » est un état, « une description vide » est une
 * faute : une chaîne blanche devient `null`, le dépôt et le formulaire
 * partagent la même lecture.
 */
function vider(valeur: string): string | null {
  const rognée = valeur.trim();
  return rognée.length > 0 ? rognée : null;
}

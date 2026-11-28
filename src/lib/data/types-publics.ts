/**
 * Types de la projection publique.
 *
 * Ils décrivent ce que le site vitrine a le droit d'afficher : des données
 * déjà normalisées par la source (URL d'image résolue, statut de publication).
 * Ils ne dépendent ni des types de l'admin, ni d'un transport particulier :
 * la démo et l'API de la Phase 6 produisent exactement ce contrat.
 */

/** Silhouettes dessinables du catalogue : une liste fermée, jamais `string`. */
export const TYPES_BATIMENT = ["villa", "immeuble", "duplex", "terrain"] as const;

export type TypeBatiment = (typeof TYPES_BATIMENT)[number];

export interface PlanPublic {
  reference: string;
  titre: string;
  typeBatiment: TypeBatiment;
  superficieM2?: number;
  nbNiveaux?: number;
  nbChambres?: number;
  nbSallesDeBain?: number;
  prixFcfa: number;
  description?: string;
  imageUrl: string;
  altPhoto: string;
  galerie?: string[];
  publie: boolean;
}

export interface BienImmobilierPublic {
  reference: string;
  titre: string;
  type: "VENTE" | "LOCATION";
  localisation: string;
  prixFcfa: number;
  surfaceM2?: number;
  nbPieces?: number;
  nbChambres?: number;
  description?: string;
  imageUrl?: string;
  publie: boolean;
}

export interface ProjetPortfolioPublic {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  location: string;
  year: string;
  surface: string;
  slug: string;
  publie: boolean;
}

export interface SectionPublique {
  id: string;
  nom: string;
  slug: string;
  resume?: string;
  description?: string;
  ordre: number;
  afficherDansNavigation: boolean;
  publie: boolean;
}

export interface CategoriePublique {
  id: string;
  sectionId: string;
  parentId: string | null;
  nom: string;
  slug: string;
  ordre: number;
  publie: boolean;
}

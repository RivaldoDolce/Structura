import { aplatirArbre, construireArbre } from "@/domaine/categories";

import type { LigneArbre } from "@/domaine/categories";
import type { Categorie } from "@/schemas/categorie";

/** Sens d'un déplacement dans la fratrie : -1 monte, +1 descend. */
export type Sens = -1 | 1;

/**
 * Lecture de l'arbre des catégories, en pur.
 *
 * Ces helpers sont la matière première de l'écran : remplacer une ligne après
 * une mutation, ordonner une fratrie, trouver la voisine d'un déplacement,
 * reconstruire le fil des parents et masquer les filles d'une archivée. Ils
 * ne touchent ni React ni le dépôt — testés sans DOM.
 */

/**
 * Remplace une catégorie dans la liste, ailleurs intacte.
 * Une idée fausse ici effacerait silencieusement une ligne du site public :
 * la copie est préférée à la mutation, et une id inconnue laisse tout tel quel.
 */
export function remplacerCategorie(
  liste: readonly Categorie[],
  categorie: Categorie
): Categorie[] {
  if (!liste.some((c) => c.id === categorie.id)) {
    return [...liste];
  }
  return liste.map((c) => (c.id === categorie.id ? categorie : c));
}

/** Les sœurs d'une catégorie (même parent) triées par ordre croissant. */
export function fratrieDe(
  categorie: Categorie,
  toutes: readonly Categorie[]
): Categorie[] {
  return toutes
    .filter((c) => c.parentId === categorie.parentId)
    .sort((a, b) => a.ordre - b.ordre);
}

/**
 * La voisine occupant la destination d'un déplacement, ou `null` si la
 * fratrie est à son bord — auquel cas l'action ne se propose même pas.
 */
export function voisineDeplacee(
  fratrie: readonly Categorie[],
  rang: number,
  sens: Sens
): Categorie | null {
  const destination = rang + sens;
  if (rang < 0 || rang >= fratrie.length) {
    return null;
  }
  return destination >= 0 && destination < fratrie.length ? (fratrie[destination] ?? null) : null;
}

/**
 * Liste après déplacement : la ligne déplacée est remplacée, et l'ancienne
 * voisine reçoit l'ordre libéré — l'échange exact qu'a opéré le dépôt.
 */
export function apresDeplacement(
  liste: readonly Categorie[],
  deplacee: Categorie,
  ancienOrdre: number
): Categorie[] {
  return liste.map((c) => {
    if (c.id === deplacee.id) {
      return deplacee;
    }
    const memeFratrie =
      c.parentId === deplacee.parentId &&
      c.sectionId === deplacee.sectionId &&
      c.ordre === deplacee.ordre;
    return memeFratrie ? { ...c, ordre: ancienOrdre } : c;
  });
}

/** Le fil des parents d'une catégorie, de la racine au père direct. */
export function cheminAncestres(
  categories: readonly Categorie[],
  parentId: string | null
): Categorie[] {
  const parId = new Map(categories.map((c) => [c.id, c]));
  const chemin: Categorie[] = [];
  let courant = parentId === null ? undefined : parId.get(parentId);
  while (courant) {
    chemin.unshift(courant);
    courant = courant.parentId === null ? undefined : parId.get(courant.parentId);
  }
  return chemin;
}

/**
 * L'arbre en lignes visibles : les filles d'une catégorie archivée
 * disparaissent avec elle — un enfant orphelin d'édition ne se comprend
 * qu'à travers son parent, et l'archive se transmet toujours vers le bas.
 */
export function lignesVisibles(categories: readonly Categorie[]): LigneArbre[] {
  const archives = new Set(
    categories.filter((c) => c.supprimeLe !== null).map((c) => c.id)
  );
  const lignes = aplatirArbre(construireArbre(categories));
  return lignes.filter((ligne) => {
    let parentId = ligne.categorie.parentId;
    while (parentId !== null) {
      if (archives.has(parentId)) {
        return false;
      }
      parentId = categories.find((c) => c.id === parentId)?.parentId ?? null;
    }
    return true;
  });
}

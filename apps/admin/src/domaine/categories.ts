import type { Categorie, SaisieCategorie } from "@/schemas/categorie";
import type { ChampSaisie } from "./sections";
/**
 * Regles metier des categories (cahier §16). L'arbre, les cycles
 * interdits et la profondeur bornee vivent ici, en pur, testes sans DOM.
 */

/** Profondeur maximale : racine, sous-categorie, sous-sous-categorie. */
export const PROFONDEUR_MAX = 2;

/** Un noeud de l'arbre : la categorie et ses enfants tries par ordre. */
export interface NoeudCategorie {
  categorie: Categorie;
  enfants: NoeudCategorie[];
}

/**
 * Construit l'arbre d'une section depuis sa liste plate.
 * Une categorie au parent inconnu remonte en racine : perdue, jamais.
 */
export function construireArbre(categories: readonly Categorie[]): NoeudCategorie[] {
  const noeuds = new Map<string, NoeudCategorie>();
  for (const categorie of categories) {
    noeuds.set(categorie.id, { categorie, enfants: [] });
  }
  const racines: NoeudCategorie[] = [];
  for (const noeud of noeuds.values()) {
    const parentId = noeud.categorie.parentId;
    const parent = parentId === null ? undefined : noeuds.get(parentId);
    if (parent && parent !== noeud) {
      parent.enfants.push(noeud);
    } else {
      racines.push(noeud);
    }
  }
  const parOrdre = (a: NoeudCategorie, b: NoeudCategorie) => a.categorie.ordre - b.categorie.ordre;
  for (const noeud of noeuds.values()) {
    noeud.enfants.sort(parOrdre);
  }
  return racines.sort(parOrdre);
}

/** Ligne aplatie : la categorie et sa profondeur reelle dans l'arbre. */
export interface LigneArbre {
  categorie: Categorie;
  profondeur: number;
}

/** L'arbre en lignes, racines puis enfants : ce que l'ecran rend. */
export function aplatirArbre(racines: readonly NoeudCategorie[]): LigneArbre[] {
  const lignes: LigneArbre[] = [];
  const visiter = (noeud: NoeudCategorie, profondeur: number): void => {
    lignes.push({ categorie: noeud.categorie, profondeur });
    for (const enfant of noeud.enfants) {
      visiter(enfant, profondeur + 1);
    }
  };
  for (const racine of racines) {
    visiter(racine, 0);
  }
  return lignes;
}

/** Identifiants des descendants, par parcours : le garde-fou anti-cycle. */
export function descendantsDe(categorieId: string, toutes: readonly Categorie[]): Set<string> {
  const parParent = new Map<string, Categorie[]>();
  for (const categorie of toutes) {
    if (categorie.parentId !== null) {
      const fratrie = parParent.get(categorie.parentId) ?? [];
      fratrie.push(categorie);
      parParent.set(categorie.parentId, fratrie);
    }
  }
  const descendants = new Set<string>();
  const file = [...(parParent.get(categorieId) ?? [])];
  while (file.length > 0) {
    const suivante = file.pop();
    if (!suivante || descendants.has(suivante.id)) {
      continue;
    }
    descendants.add(suivante.id);
    file.push(...(parParent.get(suivante.id) ?? []));
  }
  return descendants;
}

/** Profondeur qu'aurait la categorie si elle rejoignait ce parent. */
export function profondeurCible(parentId: string | null, toutes: readonly Categorie[]): number {
  if (parentId === null) {
    return 0;
  }
  const parent = toutes.find((c) => c.id === parentId);
  return parent ? parent.profondeur + 1 : 0;
}

/**
 * Motif de refus d'un deplacement, dans la langue de l'ecran.
 * Quatre refus : soi-meme, cycle, profondeur, archivee.
 */
export function raisonRefusDeplacement(
  categorie: Categorie,
  nouveauParentId: string | null,
  toutes: readonly Categorie[]
): string | null {
  if (nouveauParentId === categorie.id) {
    return "Une catégorie ne peut pas être sa propre parente : choisissez une autre place dans l'arbre.";
  }
  if (nouveauParentId !== null && descendantsDe(categorie.id, toutes).has(nouveauParentId)) {
    return "Déplacement impossible : cela créerait un cycle dans l'arbre des catégories.";
  }
  if (profondeurCible(nouveauParentId, toutes) > PROFONDEUR_MAX) {
    return `Déplacement impossible : l'arbre est limité à ${PROFONDEUR_MAX + 1} niveaux.`;
  }
  const parent = nouveauParentId === null ? null : toutes.find((c) => c.id === nouveauParentId);
  if (parent?.supprimeLe) {
    return "Déplacement impossible : la catégorie parente est archivée.";
  }
  if (categorie.supprimeLe) {
    return "Cette catégorie est archivée : elle ne se déplace plus, elle se consulte.";
  }
  return null;
}

/** Vrai si le deplacement est sain. */
export function peutDeplacerCategorie(
  categorie: Categorie,
  nouveauParentId: string | null,
  toutes: readonly Categorie[]
): boolean {
  return raisonRefusDeplacement(categorie, nouveauParentId, toutes) === null;
}

/** Place proposee : apres le dernier enfant du meme parent. */
export function ordreSuivantCategorie(
  categories: readonly Categorie[],
  parentId: string | null
): number {
  return (
    categories
      .filter((c) => c.parentId === parentId)
      .reduce((maximum, c) => Math.max(maximum, c.ordre), -1) + 1
  );
}

/** Erreurs d'une saisie, par champ : meme contrat que les sections. */
export function erreursSaisieCategorie(
  saisie: SaisieCategorie
): Partial<Record<ChampSaisie, string>> {
  const erreurs: Partial<Record<ChampSaisie, string>> = {};
  const nom = saisie.nom.trim();
  if (nom.length < 2) {
    erreurs.nom = "Renseignez un nom d'au moins 2 caractères.";
  } else if (nom.length > 80) {
    erreurs.nom = "Le nom ne peut pas dépasser 80 caractères.";
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(saisie.slug)) {
    erreurs.slug = "Corrigez l'adresse : minuscules, chiffres et tirets simples.";
  }
  if (saisie.description !== null && saisie.description.trim().length === 0) {
    erreurs.description = "La description est vide : écrivez une phrase, ou effacez-la.";
  } else if (saisie.description !== null && saisie.description.length > 4000) {
    erreurs.description = "La description ne peut pas dépasser 4000 caractères.";
  }
  if (!Number.isInteger(saisie.ordre) || saisie.ordre < 0) {
    erreurs.ordre = "L'ordre doit être un entier positif ou zéro.";
  }
  return erreurs;
}

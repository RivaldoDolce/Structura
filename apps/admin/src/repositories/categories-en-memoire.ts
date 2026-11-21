import { copier } from "@/lib/copier-json";
import { profondeurCible, raisonRefusDeplacement } from "@/domaine/categories";
import { schemaIdentifiant } from "@/schemas/base";
import { schemaCategorie } from "@/schemas/categorie";
import { ErreurRepository } from "./erreur-repository";
import type { SaisieCategorie, SaisieCreationCategorie } from "@/schemas/categorie";
import type { Categorie } from "@/schemas/categorie";
/**
 * Magasin en memoire des categories. Meme contrat que les sections :
 * il valide ses entrees et refuse avec le code de la future reponse
 * HTTP. Unicites par parent, profondeur recalculee au deplacement.
 */
export class CategoriesEnMemoire {
  private readonly categories: Categorie[];

  constructor(source: readonly Categorie[]) {
    this.categories = source.map((c) => schemaCategorie.parse(c));
  }

  /** Categories d'une section : racines puis enfants, tries par ordre. */
  async lister(sectionId: unknown): Promise<Categorie[]> {
    if (!schemaIdentifiant.safeParse(sectionId).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de section invalide.");
    }
    const section = this.categories.filter((c) => c.sectionId === sectionId);
    return copier(triArbre(section));
  }

  /**
   * Vrai si la catégorie appartient à la section.
   *
   * Une catégorie ne se détache pas de sa section : rattacher un contenu à une
   * catégorie d'une autre section produirait une ligne que l'arbre des
   * catégories ne saurait pas afficher.
   */
  appartientA(sectionId: string, categorieId: string): boolean {
    return this.categories.some(
      (categorie) => categorie.id === categorieId && categorie.sectionId === sectionId
    );
  }

  /** Cree une categorie en brouillon, a la place demandee. */
  async creer(saisie: SaisieCreationCategorie): Promise<Categorie> {
    this.verifierSection(saisie.sectionId);
    const parent = saisie.parentId === null ? null : this.trouver(saisie.parentId);
    if (parent && parent.sectionId !== saisie.sectionId) {
      throw new ErreurRepository("VALIDATION_ERROR", "Le parent appartient à une autre section.");
    }
    this.refuserSlugPris(saisie.sectionId, saisie.parentId, saisie.slug, null);
    const maintenant = new Date().toISOString();
    const creee: Categorie = {
      id: crypto.randomUUID(),
      sectionId: saisie.sectionId,
      parentId: saisie.parentId,
      profondeur: profondeurCible(saisie.parentId, this.categories),
      nom: saisie.nom,
      slug: saisie.slug,
      description: saisie.description,
      ordre: saisie.ordre,
      actif: true,
      publie: false,
      nbContenus: 0,
      creeLe: maintenant,
      misAJourLe: maintenant,
      publieLe: null,
      supprimeLe: null,
    };
    this.categories.push(schemaCategorie.parse(creee));
    return copier(creee);
  }

  /** Champs editables : jamais la place dans l'arbre. */
  async modifier(id: unknown, saisie: SaisieCategorie): Promise<Categorie> {
    const categorie = this.trouver(id);
    this.refuserArchivee(categorie, "modifier");
    this.refuserSlugPris(categorie.sectionId, categorie.parentId, saisie.slug, categorie.id);
    categorie.nom = saisie.nom;
    categorie.slug = saisie.slug;
    categorie.description = saisie.description;
    categorie.ordre = saisie.ordre;
    categorie.misAJourLe = new Date().toISOString();
    return copier(categorie);
  }

  /** Deplace : nouveau parent et ordre, profondeur recalculee. */
  async deplacer(
    id: unknown,
    destination: { parentId: string | null; ordre: number }
  ): Promise<Categorie> {
    const categorie = this.trouver(id);
    const refus = raisonRefusDeplacement(categorie, destination.parentId, this.categories);
    if (refus) {
      const structurel = /cycle|propre parente|niveaux/i.test(refus);
      throw new ErreurRepository(structurel ? "VALIDATION_ERROR" : "CONFLICT", refus);
    }
    if (destination.parentId !== null) {
      const parent = this.trouver(destination.parentId);
      if (parent.sectionId !== categorie.sectionId) {
        throw new ErreurRepository("VALIDATION_ERROR", "Le parent appartient à une autre section.");
      }
    }
    // Echange avec la voisine qui occupait deja ce rang : deux soeurs au meme
    // ordre rendraient l'ordre indefinissable, et chaque « Descendre » suivant
    // deviendrait un pile ou face. Invariant garanti : des rangs uniques a
    // fratrie egale.
    const ancienOrdre = categorie.ordre;
    const occupante = this.categories.find(
      (c) =>
        c.id !== categorie.id &&
        c.sectionId === categorie.sectionId &&
        c.parentId === destination.parentId &&
        c.ordre === destination.ordre
    );
    if (occupante) {
      occupante.ordre = ancienOrdre;
    }
    categorie.parentId = destination.parentId;
    categorie.ordre = destination.ordre;
    categorie.profondeur = profondeurCible(destination.parentId, this.categories);
    categorie.misAJourLe = new Date().toISOString();
    return copier(categorie);
  }

  /** Publie une categorie valide et horodate. */
  async publier(id: unknown): Promise<Categorie> {
    const categorie = this.trouver(id);
    if (categorie.supprimeLe) {
      throw new ErreurRepository("CONFLICT", "Cette catégorie est archivée.");
    }
    if (categorie.publie) {
      throw new ErreurRepository("CONFLICT", "Cette catégorie est déjà publiée.");
    }
    categorie.publie = true;
    categorie.publieLe = new Date().toISOString();
    categorie.misAJourLe = categorie.publieLe;
    return copier(categorie);
  }

  /** Retire du site public, sans effacer la ligne. */
  async depublier(id: unknown): Promise<Categorie> {
    const categorie = this.trouver(id);
    if (!categorie.publie) {
      throw new ErreurRepository("CONFLICT", "Cette catégorie n'est pas publiée.");
    }
    categorie.publie = false;
    categorie.publieLe = null;
    categorie.misAJourLe = new Date().toISOString();
    return copier(categorie);
  }

  /** Archivage doux : la ligne reste, le statut s'efface. */
  async archiver(id: unknown): Promise<Categorie> {
    const categorie = this.trouver(id);
    categorie.supprimeLe = new Date().toISOString();
    categorie.publie = false;
    categorie.publieLe = null;
    categorie.misAJourLe = categorie.supprimeLe;
    return copier(categorie);
  }

  private verifierSection(sectionId: unknown): void {
    if (!schemaIdentifiant.safeParse(sectionId).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de section invalide.");
    }
  }

  private trouver(id: unknown): Categorie {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de catégorie invalide.");
    }
    const categorie = this.categories.find((c) => c.id === id);
    if (!categorie) {
      throw new ErreurRepository("NOT_FOUND", "Cette catégorie n'existe pas.");
    }
    return categorie;
  }

  private refuserArchivee(categorie: Categorie, verbe: string): void {
    if (categorie.supprimeLe) {
      throw new ErreurRepository(
        "CONFLICT",
        `Cette catégorie est archivée : elle ne se ${verbe} plus.`
      );
    }
  }

  /** Le slug est unique parmi les enfants du meme parent. */
  private refuserSlugPris(
    sectionId: string,
    parentId: string | null,
    slug: string,
    saufId: string | null
  ): void {
    const occupante = this.categories.find(
      (c) =>
        c.sectionId === sectionId && c.parentId === parentId && c.slug === slug && c.id !== saufId
    );
    if (occupante) {
      throw new ErreurRepository(
        "CONFLICT",
        `L'adresse « ${slug} » est déjà utilisée par « ${occupante.nom} ».`
      );
    }
  }
}

/** Tri d'arbre : racines puis enfants, chacun par ordre. */
function triArbre(categories: Categorie[]): Categorie[] {
  const parParent = new Map<string | null, Categorie[]>();
  for (const categorie of categories) {
    const fratrie = parParent.get(categorie.parentId) ?? [];
    fratrie.push(categorie);
    parParent.set(categorie.parentId, fratrie);
  }
  for (const fratrie of parParent.values()) {
    fratrie.sort((a, b) => a.ordre - b.ordre);
  }
  const rangees: Categorie[] = [];
  const visiter = (parentId: string | null): void => {
    for (const enfant of parParent.get(parentId) ?? []) {
      rangees.push(enfant);
      visiter(enfant.id);
    }
  };
  visiter(null);
  for (const categorie of categories) {
    if (!rangees.includes(categorie)) {
      rangees.push(categorie);
    }
  }
  return rangees;
}

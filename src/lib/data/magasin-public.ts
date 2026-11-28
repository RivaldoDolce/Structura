import { sourcePubliqueDemo } from "./source-publique-demo";
import type { SourcePublique } from "./source-publique";
import type {
  BienImmobilierPublic,
  CategoriePublique,
  PlanPublic,
  ProjetPortfolioPublic,
  SectionPublique,
} from "./types-publics";

/**
 * Magasin public en lecture seule.
 *
 * Il ne connaît pas le transport : il reçoit une `SourcePublique` et applique
 * les règles qui ne doivent jamais dépendre de la source — filtrage des
 * brouillons, tris déterministes, copies défensives. Une page ne peut donc
 * ni exposer ni corrompre une donnée non publiée.
 */
export class MagasinPublic {
  constructor(private readonly source: SourcePublique) {}

  /** Plans publiés, triés par référence. */
  async listerPlansPublies(): Promise<PlanPublic[]> {
    const plans = await this.source.listerPlans();
    return plans.filter((plan) => plan.publie).map(copierPlan).sort((a, b) =>
      a.reference.localeCompare(b.reference, "fr")
    );
  }

  /**
   * Trouve un plan publié par sa référence.
   *
   * La référence vient de l'URL : elle est bornée et normalisée avant toute
   * recherche. Une valeur vide, trop longue ou hors du format attendu ne doit
   * pas déclencher de lecture inutile ni de comparaison imprévisible.
   */
  async trouverPlan(reference: string): Promise<PlanPublic | undefined> {
    const normalisee = reference.trim().toUpperCase();
    if (!normalisee || normalisee.length > 64 || !/^[A-Z0-9-]+$/.test(normalisee)) {
      return undefined;
    }

    const plans = await this.source.listerPlans();
    const trouve = plans.find(
      (plan) => plan.publie && plan.reference.toUpperCase() === normalisee
    );
    return trouve ? copierPlan(trouve) : undefined;
  }

  /** Biens immobiliers publiés, dans l'ordre éditorial de la source. */
  async listerBiensImmobilierPublies(): Promise<BienImmobilierPublic[]> {
    const biens = await this.source.listerBiensImmobiliers();
    return biens.filter((bien) => bien.publie).map((bien) => ({ ...bien }));
  }

  /** Projets portfolio publiés, dans l'ordre éditorial de la source. */
  async listerProjetsPortfolioPublies(): Promise<ProjetPortfolioPublic[]> {
    const projets = await this.source.listerProjetsPortfolio();
    return projets.filter((projet) => projet.publie).map((projet) => ({ ...projet }));
  }

  /** Sections publiées, triées par ordre puis par nom. */
  async listerSectionsPubliees(): Promise<SectionPublique[]> {
    const sections = await this.source.listerSections();
    return sections
      .filter((section) => section.publie)
      .map((section) => ({ ...section }))
      .sort((a, b) => a.ordre - b.ordre || a.nom.localeCompare(b.nom, "fr"));
  }

  /**
   * Catégories publiées, éventuellement limitées à une section.
   *
   * L'arbre est volontairement rendu à plat : les écrans publics qui le
   * consommeront choisiront leur profondeur d'affichage. `parentId` suffit à
   * reconstruire la hiérarchie sans imposer une forme au transport.
   */
  async listerCategoriesPubliees(sectionId?: string): Promise<CategoriePublique[]> {
    const cible = sectionId?.trim();
    const categories = await this.source.listerCategories();
    return categories
      .filter(
        (categorie) =>
          categorie.publie && (cible === undefined || categorie.sectionId === cible)
      )
      .map((categorie) => ({ ...categorie }))
      .sort((a, b) => a.ordre - b.ordre || a.nom.localeCompare(b.nom, "fr"));
  }
}

function copierPlan(plan: PlanPublic): PlanPublic {
  return {
    ...plan,
    galerie: plan.galerie ? [...plan.galerie] : undefined,
  };
}

/**
 * Point de composition unique de la projection publique.
 *
 * Phase 6 : remplacer `sourcePubliqueDemo` par l'adaptateur HTTP. Aucune page
 * ne change, puisque toutes consomment déjà ce magasin de façon asynchrone.
 */
export const magasinPublic = new MagasinPublic(sourcePubliqueDemo);

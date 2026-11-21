import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";
import { ordreEstComplet, peutPublierSection, raisonRefusPublication } from "@/domaine/sections";

import { schemaIdentifiant } from "@/schemas/base";
import {
  schemaSaisieCreationSection,
  schemaSaisieSection,
  schemaSectionMetier,
} from "@/schemas/section";

import { ErreurRepository } from "./erreur-repository";

import type { SectionMetier } from "@/schemas/section";

/**
 * Magasin en mémoire des sections.
 *
 * Il reproduit ce que fera le service : il **valide ses entrées** et
 **refuse**, avec le code d'erreur qui correspondra à la réponse HTTP. Un mock
 * qui accepte tout laisse passer des écrans qui ne fonctionneront qu'en Phase 6
 * — et le jour où l'API les refusera, on découvrira que l'écran n'était pas
 * prêt.
 *
 * L'archivage est doux : la ligne reste consultable, elle perd son statut
 * éditorial et devient impossible à publier tant qu'elle n'est pas restaurée.
 */
export class SectionsEnMemoire {
  private readonly sections: SectionMetier[];

  constructor(source: readonly SectionMetier[]) {
    this.sections = source.map((section) => schemaSectionMetier.parse(section));
  }

  /** Sections triées par ordre d'affichage : l'ordre est un fait, pas une preference. */
  async lister(): Promise<SectionMetier[]> {
    return copier([...this.sections].sort((gauche, droite) => gauche.ordre - droite.ordre));
  }

  /**
   * Vrai si la section existe.
   *
   * Sert aux entités qui la référencent (contenus) : la vérification est une
   * lecture, pas une mutation, et elle reste synchrone pour que le magasin
   * appelant n'ait pas à composer des promesses pour une question de fait.
   */
  existe(id: string): boolean {
    return this.sections.some((section) => section.id === id);
  }

  async publier(id: unknown): Promise<SectionMetier> {
    const section = this.trouver(id);
    if (section.publie) {
      throw new ErreurRepository(
        "CONFLICT",
        "Cette section est déjà publiée : la publier encore ne changerait rien."
      );
    }
    if (!peutPublierSection(section)) {
      throw new ErreurRepository(
        "CONFLICT",
        raisonRefusPublication(section) ?? "Publication impossible."
      );
    }
    section.publie = true;
    section.publieLe = new Date().toISOString();
    section.misAJourLe = section.publieLe;
    return copier(section);
  }

  async depublier(id: unknown): Promise<SectionMetier> {
    const section = this.trouver(id);
    if (!section.publie) {
      throw new ErreurRepository(
        "CONFLICT",
        "Cette section n'est pas publiée : la dépublier ne changerait rien."
      );
    }
    section.publie = false;
    section.publieLe = null;
    section.misAJourLe = new Date().toISOString();
    return copier(section);
  }

  async definirActif(id: unknown, actif: boolean): Promise<SectionMetier> {
    const section = this.trouver(id);
    section.actif = actif;
    section.misAJourLe = new Date().toISOString();
    return copier(section);
  }

  /** Archivage doux : la ligne reste consultable, elle perd son statut éditorial. */
  async archiver(id: unknown): Promise<SectionMetier> {
    const section = this.trouver(id);
    section.supprimeLe = new Date().toISOString();
    section.publie = false;
    section.publieLe = null;
    section.misAJourLe = section.supprimeLe;
    return copier(section);
  }

  /**
   * Réécrit toutes les positions d'un coup (§11.3).
   *
   * L'ordre reçu doit contenir exactement les sections connues : un ordre
   * partiel laisserait deux sections au même rang et aucune à la fin, état
   * que l'interface ne sait pas corriger.
   */
  async reordonner(ordre: unknown): Promise<SectionMetier[]> {
    const recus = Array.isArray(ordre) ? ordre : [];
    const identifiants = this.sections.map((section) => section.id);

    if (!ordreEstComplet(recus as string[], identifiants)) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "L'ordre reçu ne contient pas exactement toutes les sections connues."
      );
    }

    const parIdentifiant = new Map(this.sections.map((section) => [section.id, section]));
    const rangees = (recus as string[]).map((identifiant, index) => {
      const section = parIdentifiant.get(identifiant);
      if (!section) {
        // Invariant : `ordreEstComplet` l'exclut déjà. Si cette garde saute un
        // jour, on veut une erreur franche, pas une section à un rang faux.
        throw new ErreurRepository("VALIDATION_ERROR", "Section inconnue dans l'ordre demandé.");
      }
      section.ordre = index + 1;
      section.misAJourLe = new Date().toISOString();
      return section;
    });

    return copier([...rangees].sort((gauche, droite) => gauche.ordre - droite.ordre));
  }

  /**
   * Création d'une section, en brouillon.
   *
   * Trois unicitées sont vérifiées — code, slug, position — parce que le
   * service les vérifiera : le code identifie la ligne, le slug est une
   * adresse publique, et deux sections au même rang ne se départagent par
   * aucun critère que l'interface saurait montrer. Publier n'est **jamais** un
   * effet de bord de la création : mettre une page en ligne reste un geste
   * délibéré, confirmé depuis la liste.
   */
  async creer(saisie: unknown): Promise<SectionMetier> {
    const valide = schemaSaisieCreationSection.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    this.refuserUnicite(
      (section) => section.code === donnees.code,
      `Le code technique « ${donnees.code} » est déjà utilisé par`
    );
    this.refuserUnicite(
      (section) => section.slug === donnees.slug,
      `L'adresse « ${donnees.slug} » est déjà utilisée par`
    );
    this.refuserUnicite(
      (section) => section.ordre === donnees.ordre,
      `La position ${donnees.ordre} est déjà occupée par`
    );

    const maintenant = new Date().toISOString();
    const creee: SectionMetier = {
      id: crypto.randomUUID(),
      code: donnees.code,
      nom: donnees.nom,
      slug: donnees.slug,
      resume: donnees.resume,
      description: donnees.description,
      ordre: donnees.ordre,
      actif: true,
      publie: false,
      afficherDansNavigation: donnees.afficherDansNavigation,
      nbCategories: 0,
      nbContenus: 0,
      creeLe: maintenant,
      misAJourLe: maintenant,
      publieLe: null,
      supprimeLe: null,
    };

    this.sections.push(schemaSectionMetier.parse(creee));
    return copier(creee);
  }

  /**
   * Enregistrement des champs éditables d'une section.
   *
   * Le code, le statut de publication et les compteurs ne sont pas dans la
   * saisie : ils ne peuvent donc pas changer par inadvertance au détour d'un
   * formulaire. Une section archivée n'est plus un objet éditorial — la
   * modifier donnerait l'illusion qu'elle est encore vivante.
   */
  async modifier(id: unknown, saisie: unknown): Promise<SectionMetier> {
    const section = this.trouver(id);
    if (section.supprimeLe) {
      throw new ErreurRepository(
        "CONFLICT",
        "Cette section est archivée : elle ne se modifie plus, elle se consulte."
      );
    }

    const valide = schemaSaisieSection.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    // L'unicité du slug exclut la section elle-même : s'enregistrer sans
    // renommer son adresse ne doit pas être pris pour un doublon.
    this.refuserUnicite(
      (candidate) => candidate.slug === donnees.slug && candidate.id !== section.id,
      `L'adresse « ${donnees.slug} » est déjà utilisée par`
    );

    section.nom = donnees.nom;
    section.slug = donnees.slug;
    section.resume = donnees.resume;
    section.description = donnees.description;
    section.ordre = donnees.ordre;
    section.afficherDansNavigation = donnees.afficherDansNavigation;
    section.misAJourLe = new Date().toISOString();
    return copier(section);
  }

  /** Refuse si une section déjà connue satisfait le critère, en la nommant. */
  private refuserUnicite(critere: (section: SectionMetier) => boolean, message: string): void {
    const occupante = this.sections.find(critere);
    if (occupante) {
      throw new ErreurRepository("CONFLICT", `${message} la section « ${occupante.nom} ».`);
    }
  }

  /**
   * Résolution d'un identifiant.
   *
   * Le format est vérifié avant la recherche : une entrée mal formée est une
   * requête invalide (400), pas une absence (404). Confondre les deux ferait
   * croire à l'opérateur qu'une section a disparu alors que sa saisie était
   * fausse.
   */
  private trouver(id: unknown): SectionMetier {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de section invalide.");
    }

    const section = this.sections.find((candidate) => candidate.id === id);
    if (!section) {
      throw new ErreurRepository("NOT_FOUND", "Cette section n'existe pas.");
    }
    return section;
  }
}

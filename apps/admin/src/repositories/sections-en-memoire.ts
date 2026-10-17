import { copier } from "@/lib/copier-json";
import { ordreEstComplet, peutPublierSection, raisonRefusPublication } from "@/domaine/sections";

import { schemaIdentifiant } from "@/schemas/base";
import { schemaSectionMetier } from "@/schemas/section";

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

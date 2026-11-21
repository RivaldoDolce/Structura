import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";
import {
  raisonRefusCouverture,
  raisonRefusPublicationContenu,
  trierContenus,
} from "@/domaine/contenu";

import { schemaIdentifiant } from "@/schemas/base";
import {
  schemaContenu,
  schemaSaisieContenu,
  schemaSaisieCreationContenu,
} from "@/schemas/contenu";

import { ErreurRepository } from "./erreur-repository";

import type { CibleCouverture } from "@/domaine/contenu";
import type { Contenu, SaisieContenu } from "@/schemas/contenu";

/**
 * Dépendances inter-entités du magasin.
 *
 * Le magasin des contenus ne connaît ni les sections, ni les catégories, ni les
 * médias : il reçoit de quoi répondre aux trois questions qui engagent une
 * autre entité — la section existe-t-elle, la catégorie lui appartient-elle, ce
 * média peut-il servir de couverture ? En Phase 6, ces réponses viendront des
 * clés étrangères du service ; ici, elles sont injectées pour que le magasin
 * reste testable seul.
 */
export interface DependancesContenus {
  sectionExiste: (id: string) => boolean;
  categorieDeSection: (sectionId: string, categorieId: string) => boolean;
  mediaPourCouverture: (id: string) => CibleCouverture | null;
  /** Ajuste le compteur d'usages du média : +1 à la pose, −1 au retrait. */
  ajusterUtilisation: (mediaId: string, delta: 1 | -1) => void;
}

/**
 * Magasin en mémoire des contenus.
 *
 * Il reproduit ce que fera le service : il **valide ses entrées** et **refuse**
 * avec le code d'erreur qui correspondra à la réponse HTTP. Un mock qui accepte
 * tout laisserait passer des écrans qui ne fonctionneront qu'en Phase 6.
 *
 * Trois invariants y sont tenus, que le formulaire ne peut pas garantir seul :
 * l'adresse est unique dans sa section, le type ne change plus après création,
 * et une couverture n'est jamais un fichier inutilisable. Les usages des médias
 * suivent les couvertures : le magasin ne peut pas laisser une image se dire
 * « utilisée par zéro contenu » alors qu'elle illustre une page.
 */
export class ContenusEnMemoire {
  private readonly contenus: Contenu[];
  private readonly dependances: DependancesContenus;

  constructor(source: readonly Contenu[], dependances: DependancesContenus) {
    this.contenus = source.map((contenu) => schemaContenu.parse(contenu));
    this.dependances = dependances;
  }

  /** Contenus triés : dernière modification d'abord, titre en départage (N10). */
  async lister(): Promise<Contenu[]> {
    return copier(trierContenus(this.contenus));
  }

  /**
   * Fiche minimale d'un contenu pour une association éditoriale, ou `null`.
   *
   * Le portfolio n'a besoin que du titre et du statut : il refuse un contenu
   * archivé et nomme le contenu fautif. Le magasin garde le reste privé.
   */
  pourAssociation(id: string): { titre: string; statut: string } | null {
    const contenu = this.contenus.find((candidat) => candidat.id === id);
    return contenu ? { titre: contenu.titre, statut: contenu.statut } : null;
  }

  /**
   * Création d'un contenu, toujours en brouillon.
   *
   * Publier n'est jamais un effet de bord de la création : mettre une page en
   * ligne reste un geste délibéré, confirmé depuis la liste. Le type, lui, est
   * choisi ici et ne se change plus ensuite — il décide de la forme publique.
   */
  async creer(saisie: unknown): Promise<Contenu> {
    const valide = schemaSaisieCreationContenu.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    this.verifierReferences(donnees);
    this.refuserUnicite(donnees.sectionId, donnees.slug, null);

    const maintenant = new Date().toISOString();
    const cree: Contenu = {
      id: crypto.randomUUID(),
      sectionId: donnees.sectionId,
      categorieId: donnees.categorieId,
      type: donnees.type,
      slug: donnees.slug,
      titre: donnees.titre,
      extrait: donnees.extrait,
      contenu: donnees.contenu,
      couvertureMediaId: donnees.couvertureMediaId,
      statut: "BROUILLON",
      publieLe: null,
      seoTitre: donnees.seoTitre,
      seoDescription: donnees.seoDescription,
      creeLe: maintenant,
      misAJourLe: maintenant,
      supprimeLe: null,
    };

    this.contenus.push(schemaContenu.parse(cree));
    this.noterCouverture(null, cree.couvertureMediaId);
    return copier(cree);
  }

  /**
   * Enregistrement des champs éditables.
   *
   * Ni le type, ni le statut, ni les dates ne sont dans la saisie : ils ne
   * peuvent donc pas changer au détour d'un formulaire. Une section ou une
   * catégorie reste modifiable — c'est un rangement éditorial — mais l'adresse
   * doit rester libre dans la section d'arrivée.
   */
  async modifier(id: unknown, saisie: unknown): Promise<Contenu> {
    const contenu = this.trouver(id);
    if (contenu.statut === "ARCHIVE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce contenu est archivé : il ne se modifie plus, il se consulte."
      );
    }

    const valide = schemaSaisieContenu.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    this.verifierReferences(donnees);
    this.refuserUnicite(donnees.sectionId, donnees.slug, contenu.id);

    const ancienneCouverture = contenu.couvertureMediaId;
    contenu.sectionId = donnees.sectionId;
    contenu.categorieId = donnees.categorieId;
    contenu.slug = donnees.slug;
    contenu.titre = donnees.titre;
    contenu.extrait = donnees.extrait;
    contenu.contenu = donnees.contenu;
    contenu.couvertureMediaId = donnees.couvertureMediaId;
    contenu.seoTitre = donnees.seoTitre;
    contenu.seoDescription = donnees.seoDescription;
    contenu.misAJourLe = new Date().toISOString();

    this.noterCouverture(ancienneCouverture, contenu.couvertureMediaId);
    return copier(contenu);
  }

  /** Publie un contenu valide et horodate la publication. */
  async publier(id: unknown): Promise<Contenu> {
    const contenu = this.trouver(id);
    if (contenu.statut === "PUBLIE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce contenu est déjà publié : le publier encore ne changerait rien."
      );
    }

    const refus = raisonRefusPublicationContenu(contenu);
    if (refus !== null) {
      throw new ErreurRepository("CONFLICT", refus);
    }

    contenu.statut = "PUBLIE";
    contenu.publieLe = new Date().toISOString();
    contenu.misAJourLe = contenu.publieLe;
    return copier(contenu);
  }

  /** Retire le contenu du site public et efface la date de publication. */
  async depublier(id: unknown): Promise<Contenu> {
    const contenu = this.trouver(id);
    if (contenu.statut !== "PUBLIE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce contenu n'est pas publié : le dépublier ne changerait rien."
      );
    }

    contenu.statut = "BROUILLON";
    contenu.publieLe = null;
    contenu.misAJourLe = new Date().toISOString();
    return copier(contenu);
  }

  /**
   * Archivage doux, définitif dans cette version.
   *
   * La ligne reste consultable ; elle perd son statut éditorial. La couverture
   * n'est pas libérée : la référence subsiste, et une éventuelle restauration
   * la retrouverait telle quelle.
   */
  async archiver(id: unknown): Promise<Contenu> {
    const contenu = this.trouver(id);
    if (contenu.statut === "ARCHIVE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce contenu est déjà archivé : il est conservé pour consultation."
      );
    }

    contenu.statut = "ARCHIVE";
    contenu.publieLe = null;
    contenu.supprimeLe = new Date().toISOString();
    contenu.misAJourLe = contenu.supprimeLe;
    return copier(contenu);
  }

  /**
   * Vérifie qu'une saisie ne référence que des entités connues.
   *
   * La couverture est jugée par la règle du domaine : une image prête et non
   * archivée. Un formulaire peut toujours envoyer un identifiant périmé — un
   * média archivé dans un autre onglet, par exemple — et le service ne doit pas
   * le croire sur parole.
   */
  private verifierReferences(saisie: SaisieContenu): void {
    if (!this.dependances.sectionExiste(saisie.sectionId)) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "La section choisie n'existe pas : rattachez le contenu à une section connue."
      );
    }

    if (
      saisie.categorieId !== null &&
      !this.dependances.categorieDeSection(saisie.sectionId, saisie.categorieId)
    ) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "La catégorie choisie n'appartient pas à cette section."
      );
    }

    if (saisie.couvertureMediaId !== null) {
      const media = this.dependances.mediaPourCouverture(saisie.couvertureMediaId);
      if (media === null) {
        throw new ErreurRepository(
          "VALIDATION_ERROR",
          "La couverture choisie n'existe pas dans la médiathèque."
        );
      }
      const refus = raisonRefusCouverture(media);
      if (refus !== null) {
        throw new ErreurRepository("VALIDATION_ERROR", refus);
      }
    }
  }

  /** Refuse si l'adresse est déjà prise dans la section, en nommant l'occupant. */
  private refuserUnicite(sectionId: string, slug: string, idExclu: string | null): void {
    const occupant = this.contenus.find(
      (candidat) =>
        candidat.sectionId === sectionId && candidat.slug === slug && candidat.id !== idExclu
    );
    if (occupant) {
      throw new ErreurRepository(
        "CONFLICT",
        `L'adresse « ${slug} » est déjà utilisée par le contenu « ${occupant.titre} » ` +
          "dans cette section."
      );
    }
  }

  /** Applique le delta d'usages d'une couverture qui change. */
  private noterCouverture(ancienne: string | null, nouvelle: string | null): void {
    if (ancienne === nouvelle) {
      return;
    }
    if (ancienne !== null) {
      this.dependances.ajusterUtilisation(ancienne, -1);
    }
    if (nouvelle !== null) {
      this.dependances.ajusterUtilisation(nouvelle, 1);
    }
  }

  /**
   * Résolution d'un identifiant.
   *
   * Le format est vérifié avant la recherche : une entrée mal formée est une
   * requête invalide (400), pas une absence (404). Confondre les deux ferait
   * croire à l'opérateur qu'un contenu a disparu alors que sa saisie était
   * fausse.
   */
  private trouver(id: unknown): Contenu {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de contenu invalide.");
    }

    const contenu = this.contenus.find((candidat) => candidat.id === id);
    if (!contenu) {
      throw new ErreurRepository("NOT_FOUND", "Ce contenu n'existe pas.");
    }
    return contenu;
  }
}

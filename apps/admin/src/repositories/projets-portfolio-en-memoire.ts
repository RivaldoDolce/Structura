import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";
import { raisonRefusImage } from "@/domaine/media";
import { raisonRefusPublicationProjet, trierProjets } from "@/domaine/portfolio";

import { schemaIdentifiant } from "@/schemas/base";
import { schemaProjetPortfolio, schemaSaisieProjetPortfolio } from "@/schemas/portfolio";

import { ErreurRepository } from "./erreur-repository";

import type { CibleImage } from "@/domaine/media";
import type { ProjetPortfolio, SaisieProjetPortfolio } from "@/schemas/portfolio";

/**
 * Dépendances inter-entités du magasin.
 *
 * Le portfolio ne connaît ni les sections, ni les catégories, ni les médias, ni
 * les contenus : il reçoit de quoi répondre aux quatre questions qui engagent
 * une autre entité. En Phase 6, ces réponses viendront des clés étrangères du
 * service ; ici, elles sont injectées pour que le magasin reste testable seul.
 */
export interface DependancesProjetsPortfolio {
  sectionExiste: (id: string) => boolean;
  categorieDeSection: (sectionId: string, categorieId: string) => boolean;
  mediaPourImage: (id: string) => CibleImage | null;
  contenuPourAssociation: (id: string) => { titre: string; statut: string } | null;
  /** Ajuste le compteur d'usages du média : +1 à la pose, −1 au retrait. */
  ajusterUtilisation: (mediaId: string, delta: 1 | -1) => void;
}

/**
 * Magasin en mémoire du portfolio.
 *
 * Il reproduit ce que fera le service : il valide ses entrées et refuse avec le
 * code d'erreur qui correspondra à la réponse HTTP. Quatre invariants y sont
 * tenus, que le formulaire ne peut pas garantir seul : le slug est unique
 * globalement, la couverture et la galerie ne désignent que des images prêtes
 * et non archivées, les contenus associés ne sont pas archivés, et une
 * publication a toujours une couverture. Les usages des médias suivent les
 * compositions : une image ne peut pas se dire « utilisée par zéro projet »
 * alors qu'elle illustre une carte.
 */
export class ProjetsPortfolioEnMemoire {
  private readonly projets: ProjetPortfolio[];
  private readonly dependances: DependancesProjetsPortfolio;

  constructor(source: readonly ProjetPortfolio[], dependances: DependancesProjetsPortfolio) {
    this.projets = source.map((projet) => schemaProjetPortfolio.parse(projet));
    this.dependances = dependances;
  }

  /** Projets triés : dernière modification d'abord, titre en départage. */
  async lister(): Promise<ProjetPortfolio[]> {
    return copier(trierProjets(this.projets));
  }

  /**
   * Création d'un projet, toujours en brouillon.
   *
   * Publier n'est jamais un effet de bord de la création : une carte de
   * portfolio engage l'image et le récit de l'entreprise, et reste un geste
   * délibéré depuis la liste.
   */
  async creer(saisie: unknown): Promise<ProjetPortfolio> {
    const valide = schemaSaisieProjetPortfolio.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    this.verifierReferences(donnees);
    this.refuserUnicite(donnees.slug, null);

    const maintenant = new Date().toISOString();
    const cree = schemaProjetPortfolio.parse({
      id: crypto.randomUUID(),
      ...donnees,
      statut: "BROUILLON",
      publieLe: null,
      creeLe: maintenant,
      misAJourLe: maintenant,
      supprimeLe: null,
    } satisfies ProjetPortfolio);

    this.projets.push(cree);
    this.noterImages(null, [], cree.couvertureMediaId, cree.galerie);
    return copier(cree);
  }

  /**
   * Enregistrement des champs éditables.
   *
   * Ni le statut, ni les dates ne sont dans la saisie : ils ne peuvent donc pas
   * changer au détour d'un formulaire. Une section ou une catégorie reste
   * modifiable — c'est un rangement éditorial — mais l'adresse doit rester
   * libre, globalement.
   */
  async modifier(id: unknown, saisie: unknown): Promise<ProjetPortfolio> {
    const projet = this.trouver(id);
    if (projet.statut === "ARCHIVE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce projet est archivé : il ne se modifie plus, il se consulte."
      );
    }

    const valide = schemaSaisieProjetPortfolio.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    this.verifierReferences(donnees);
    this.refuserUnicite(donnees.slug, projet.id);

    const ancienneCouverture = projet.couvertureMediaId;
    const ancienneGalerie = [...projet.galerie];

    projet.titre = donnees.titre;
    projet.slug = donnees.slug;
    projet.resume = donnees.resume;
    projet.description = donnees.description;
    projet.localisation = donnees.localisation;
    projet.annee = donnees.annee;
    projet.surface = donnees.surface;
    projet.sectionId = donnees.sectionId;
    projet.categorieId = donnees.categorieId;
    projet.couvertureMediaId = donnees.couvertureMediaId;
    projet.galerie = [...donnees.galerie];
    projet.contenusAssocies = [...donnees.contenusAssocies];
    projet.misAJourLe = new Date().toISOString();

    this.noterImages(
      ancienneCouverture,
      ancienneGalerie,
      projet.couvertureMediaId,
      projet.galerie
    );
    return copier(projet);
  }

  /** Publie un projet valide et horodate la publication. */
  async publier(id: unknown): Promise<ProjetPortfolio> {
    const projet = this.trouver(id);
    if (projet.statut === "PUBLIE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce projet est déjà publié : le publier encore ne changerait rien."
      );
    }

    const refus = raisonRefusPublicationProjet(projet);
    if (refus !== null) {
      throw new ErreurRepository("CONFLICT", refus);
    }

    projet.statut = "PUBLIE";
    projet.publieLe = new Date().toISOString();
    projet.misAJourLe = projet.publieLe;
    return copier(projet);
  }

  /** Retire le projet du site public et efface la date de publication. */
  async depublier(id: unknown): Promise<ProjetPortfolio> {
    const projet = this.trouver(id);
    if (projet.statut !== "PUBLIE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce projet n'est pas publié : le dépublier ne changerait rien."
      );
    }

    projet.statut = "BROUILLON";
    projet.publieLe = null;
    projet.misAJourLe = new Date().toISOString();
    return copier(projet);
  }

  /**
   * Archivage doux, définitif dans cette version.
   *
   * La fiche reste consultable ; elle perd son statut éditorial. Les images ne
   * sont pas libérées : la référence subsiste, et une éventuelle restauration
   * la retrouverait telle quelle.
   */
  async archiver(id: unknown): Promise<ProjetPortfolio> {
    const projet = this.trouver(id);
    if (projet.statut === "ARCHIVE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce projet est déjà archivé : il est conservé pour consultation."
      );
    }

    projet.statut = "ARCHIVE";
    projet.publieLe = null;
    projet.supprimeLe = new Date().toISOString();
    projet.misAJourLe = projet.supprimeLe;
    return copier(projet);
  }

  /**
   * Vérifie qu'une saisie ne référence que des entités connues et utilisables.
   *
   * Un formulaire peut toujours envoyer un identifiant périmé — une image
   * archivée dans un autre onglet, un contenu archivé entre-temps — et le
   * service ne doit pas le croire sur parole.
   */
  private verifierReferences(saisie: SaisieProjetPortfolio): void {
    if (!this.dependances.sectionExiste(saisie.sectionId)) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "La section choisie n'existe pas : rattachez le projet à une section connue."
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
      const media = this.dependances.mediaPourImage(saisie.couvertureMediaId);
      if (media === null) {
        throw new ErreurRepository(
          "VALIDATION_ERROR",
          "La couverture choisie n'existe pas dans la médiathèque."
        );
      }
      const refus = raisonRefusImage(media, "couverture");
      if (refus !== null) {
        throw new ErreurRepository("VALIDATION_ERROR", refus);
      }
    }

    for (const id of saisie.galerie) {
      const media = this.dependances.mediaPourImage(id);
      if (media === null) {
        throw new ErreurRepository(
          "VALIDATION_ERROR",
          "L'image de galerie choisie n'existe pas dans la médiathèque."
        );
      }
      const refus = raisonRefusImage(media, "galerie");
      if (refus !== null) {
        throw new ErreurRepository("VALIDATION_ERROR", refus);
      }
    }

    for (const id of saisie.contenusAssocies) {
      const contenu = this.dependances.contenuPourAssociation(id);
      if (contenu === null) {
        throw new ErreurRepository(
          "VALIDATION_ERROR",
          "Le contenu associé choisi n'existe pas."
        );
      }
      if (contenu.statut === "ARCHIVE") {
        throw new ErreurRepository(
          "VALIDATION_ERROR",
          `Le contenu « ${contenu.titre} » est archivé : retirez-le des contenus associés.`
        );
      }
    }
  }

  /** Refuse si l'adresse est déjà prise, en nommant le projet occupant. */
  private refuserUnicite(slug: string, idExclu: string | null): void {
    const occupant = this.projets.find(
      (candidat) => candidat.slug === slug && candidat.id !== idExclu
    );
    if (occupant) {
      throw new ErreurRepository(
        "CONFLICT",
        `L'adresse « ${slug} » est déjà utilisée par le projet « ${occupant.titre} ».`
      );
    }
  }

  /**
   * Applique le delta d'usages des images qui changent.
   *
   * Le calcul se fait sur des ensembles : une image qui passe de la couverture
   * à la galerie reste utilisée une fois, et ne doit ni décrémenter ni
   * incrémenter le compteur. L'archivage ne passe pas par ici : la référence
   * subsiste.
   */
  private noterImages(
    ancienneCouverture: string | null,
    ancienneGalerie: readonly string[],
    nouvelleCouverture: string | null,
    nouvelleGalerie: readonly string[]
  ): void {
    const anciennes = new Set<string>();
    if (ancienneCouverture !== null) {
      anciennes.add(ancienneCouverture);
    }
    for (const id of ancienneGalerie) {
      anciennes.add(id);
    }

    const nouvelles = new Set<string>();
    if (nouvelleCouverture !== null) {
      nouvelles.add(nouvelleCouverture);
    }
    for (const id of nouvelleGalerie) {
      nouvelles.add(id);
    }

    for (const id of anciennes) {
      if (!nouvelles.has(id)) {
        this.dependances.ajusterUtilisation(id, -1);
      }
    }
    for (const id of nouvelles) {
      if (!anciennes.has(id)) {
        this.dependances.ajusterUtilisation(id, 1);
      }
    }
  }

  /**
   * Résolution d'un identifiant.
   *
   * Le format est vérifié avant la recherche : une entrée mal formée est une
   * requête invalide (400), pas une absence (404). Confondre les deux ferait
   * croire à l'opérateur qu'un projet a disparu alors que sa saisie était
   * fausse.
   */
  private trouver(id: unknown): ProjetPortfolio {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de projet invalide.");
    }

    const projet = this.projets.find((candidat) => candidat.id === id);
    if (!projet) {
      throw new ErreurRepository("NOT_FOUND", "Ce projet n'existe pas.");
    }
    return projet;
  }
}

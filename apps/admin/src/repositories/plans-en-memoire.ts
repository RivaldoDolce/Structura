import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";
import { raisonRefusDocument, raisonRefusImage } from "@/domaine/media";
import {
  raisonRefusPublicationPlan,
  referenceValide,
  trierPlans,
} from "@/domaine/plan";

import { schemaIdentifiant } from "@/schemas/base";
import { schemaPlan, schemaSaisieCreationPlan, schemaSaisiePlan } from "@/schemas/plan";

import { ErreurRepository } from "./erreur-repository";

import type { CibleDocument, CibleImage } from "@/domaine/media";
import type { Plan, SaisiePlan } from "@/schemas/plan";

/**
 * Dépendances inter-entités du magasin des plans.
 *
 * Un plan ne connaît ni la médiathèque ni les compteurs d'usages : il reçoit
 * de quoi répondre aux trois questions qui engagent un média. En Phase 6, ces
 * réponses viendront des clés étrangères et des triggers du service ; ici,
 * elles sont injectées pour que le magasin reste testable seul.
 */
export interface DependancesPlans {
  mediaPourImage: (id: string) => CibleImage | null;
  mediaPourDocument: (id: string) => CibleDocument | null;
  /** Ajuste le compteur d'usages du média : +1 à la pose, −1 au retrait. */
  ajusterUtilisation: (mediaId: string, delta: 1 | -1) => void;
}

/** Composition média d'un plan : trois références qui doivent rester cohérentes. */
interface CompositionPlan {
  couvertureMediaId: string | null;
  fichierMediaId: string | null;
  galerie: readonly string[];
}

/**
 * Magasin en mémoire des plans du catalogue.
 *
 * Il reproduit ce que fera le service : il valide ses entrées et refuse avec le
 * code d'erreur qui correspondra à la réponse HTTP. Quatre invariants y sont
 * tenus, que le formulaire ne peut pas garantir seul : la référence est unique
 * globalement, la couverture et la galerie ne désignent que des images prêtes
 * et non archivées, le fichier complet n'est qu'un document prêt, et une
 * publication a toujours de quoi se vendre. Les usages des médias suivent les
 * compositions : une image ne peut pas se dire « utilisée par zéro plan » alors
 * qu'elle illustre une carte.
 */
export class PlansEnMemoire {
  private readonly plans: Plan[];
  private readonly dependances: DependancesPlans;

  constructor(source: readonly Plan[], dependances: DependancesPlans) {
    this.plans = source.map((plan) => schemaPlan.parse(plan));
    this.dependances = dependances;
  }

  /** Plans triés : dernière modification d'abord, titre en départage. */
  async lister(): Promise<Plan[]> {
    return copier(trierPlans(this.plans));
  }

  /**
   * Création d'un plan, toujours en brouillon.
   *
   * Publier n'est jamais un effet de bord de la création : un plan engage un
   * prix et une promesse de livrable, et reste un geste délibéré depuis la
   * liste, une fois la fiche enregistrée.
   */
  async creer(saisie: unknown): Promise<Plan> {
    const valide = schemaSaisieCreationPlan.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    this.verifierReferences(donnees);
    this.refuserUnicite(donnees.reference, null);

    const maintenant = new Date().toISOString();
    const cree = schemaPlan.parse({
      id: crypto.randomUUID(),
      ...donnees,
      nbVentes: 0,
      statut: "BROUILLON",
      publieLe: null,
      creeLe: maintenant,
      misAJourLe: maintenant,
      supprimeLe: null,
    } satisfies Plan);

    this.plans.push(cree);
    this.noterComposition(
      { couvertureMediaId: null, fichierMediaId: null, galerie: [] },
      cree
    );
    return copier(cree);
  }

  /**
   * Enregistrement des champs éditables.
   *
   * Ni la référence, ni le statut, ni les dates ne sont dans la saisie : ils ne
   * peuvent donc pas changer au détour d'un formulaire. La référence est figée
   * parce que l'adresse publique du plan est construite dessus.
   */
  async modifier(id: unknown, saisie: unknown): Promise<Plan> {
    const plan = this.trouver(id);
    if (plan.statut === "ARCHIVE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce plan est archivé : il ne se modifie plus, il se consulte."
      );
    }

    const valide = schemaSaisiePlan.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    this.verifierReferences(donnees);

    const avant: CompositionPlan = {
      couvertureMediaId: plan.couvertureMediaId,
      fichierMediaId: plan.fichierMediaId,
      galerie: [...plan.galerie],
    };

    plan.titre = donnees.titre;
    plan.typeBatiment = donnees.typeBatiment;
    plan.prixFcfa = donnees.prixFcfa;
    plan.superficieM2 = donnees.superficieM2;
    plan.nbNiveaux = donnees.nbNiveaux;
    plan.nbChambres = donnees.nbChambres;
    plan.nbSallesDeBain = donnees.nbSallesDeBain;
    plan.description = donnees.description;
    plan.caracteristiques = [...donnees.caracteristiques];
    plan.couvertureMediaId = donnees.couvertureMediaId;
    plan.fichierMediaId = donnees.fichierMediaId;
    plan.galerie = [...donnees.galerie];
    plan.misAJourLe = new Date().toISOString();

    this.noterComposition(avant, plan);
    return copier(plan);
  }

  /** Publie un plan complet et horodate la publication. */
  async publier(id: unknown): Promise<Plan> {
    const plan = this.trouver(id);
    if (plan.statut === "PUBLIE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce plan est déjà publié : le publier encore ne changerait rien."
      );
    }

    const refus = raisonRefusPublicationPlan(plan);
    if (refus !== null) {
      throw new ErreurRepository("CONFLICT", refus);
    }

    plan.statut = "PUBLIE";
    plan.publieLe = new Date().toISOString();
    plan.misAJourLe = plan.publieLe;
    return copier(plan);
  }

  /** Retire le plan du site public et efface la date de publication. */
  async depublier(id: unknown): Promise<Plan> {
    const plan = this.trouver(id);
    if (plan.statut !== "PUBLIE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce plan n'est pas publié : le dépublier ne changerait rien."
      );
    }

    plan.statut = "BROUILLON";
    plan.publieLe = null;
    plan.misAJourLe = new Date().toISOString();
    return copier(plan);
  }

  /**
   * Archivage doux, définitif dans cette version.
   *
   * La fiche reste consultable ; elle perd son statut éditorial. Les images et
   * le fichier ne sont pas libérés : la référence subsiste, et une éventuelle
   * restauration la retrouverait telle quelle.
   */
  async archiver(id: unknown): Promise<Plan> {
    const plan = this.trouver(id);
    if (plan.statut === "ARCHIVE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce plan est déjà archivé : il est conservé pour consultation."
      );
    }

    plan.statut = "ARCHIVE";
    plan.publieLe = null;
    plan.supprimeLe = new Date().toISOString();
    plan.misAJourLe = plan.supprimeLe;
    return copier(plan);
  }

  /**
   * Vérifie qu'une saisie ne référence que des médias connus et utilisables.
   *
   * La référence est contrôlée ici aussi : le schéma la valide à la création,
   * mais le magasin reste la dernière barrière si un appelant contourne le
   * formulaire.
   */
  private verifierReferences(saisie: SaisiePlan | (SaisiePlan & { reference: string })): void {
    if ("reference" in saisie && !referenceValide(saisie.reference)) {
      throw new ErreurRepository("VALIDATION_ERROR", "La référence du plan est invalide.");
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

    if (saisie.fichierMediaId !== null) {
      const media = this.dependances.mediaPourDocument(saisie.fichierMediaId);
      if (media === null) {
        throw new ErreurRepository(
          "VALIDATION_ERROR",
          "Le fichier complet choisi n'existe pas dans la médiathèque."
        );
      }
      const refus = raisonRefusDocument(media);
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
  }

  /** Refuse si la référence est déjà prise, en nommant le plan occupant. */
  private refuserUnicite(reference: string, idExclu: string | null): void {
    const occupant = this.plans.find(
      (candidat) => candidat.reference === reference && candidat.id !== idExclu
    );
    if (occupant) {
      throw new ErreurRepository(
        "CONFLICT",
        `La référence « ${reference} » est déjà utilisée par le plan « ${occupant.titre} ».`
      );
    }
  }

  /**
   * Applique le delta d'usages des médias qui changent.
   *
   * Le calcul se fait sur des ensembles : une image qui passe de la couverture
   * à la galerie reste utilisée une fois, et ne doit ni décrémenter ni
   * incrémenter le compteur. Le fichier complet compte aussi : il est livré
   * après paiement, donc il appartient à la composition du plan.
   */
  private noterComposition(avant: CompositionPlan, apres: CompositionPlan): void {
    const anciens = referencesDe(avant);
    const nouveaux = referencesDe(apres);

    for (const id of anciens) {
      if (!nouveaux.has(id)) {
        this.dependances.ajusterUtilisation(id, -1);
      }
    }
    for (const id of nouveaux) {
      if (!anciens.has(id)) {
        this.dependances.ajusterUtilisation(id, 1);
      }
    }
  }

  /**
   * Résolution d'un identifiant.
   *
   * Le format est vérifié avant la recherche : une entrée mal formée est une
   * requête invalide (400), pas une absence (404). Confondre les deux ferait
   * croire à l'opérateur qu'un plan a disparu alors que sa requête était
   * fausse.
   */
  private trouver(id: unknown): Plan {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de plan invalide.");
    }

    const plan = this.plans.find((candidat) => candidat.id === id);
    if (!plan) {
      throw new ErreurRepository("NOT_FOUND", "Ce plan n'existe pas.");
    }
    return plan;
  }
}

/** Ensemble des médias référencés par une composition, sans doublon. */
function referencesDe(composition: CompositionPlan): Set<string> {
  const references = new Set<string>();
  if (composition.couvertureMediaId !== null) {
    references.add(composition.couvertureMediaId);
  }
  if (composition.fichierMediaId !== null) {
    references.add(composition.fichierMediaId);
  }
  for (const id of composition.galerie) {
    references.add(id);
  }
  return references;
}

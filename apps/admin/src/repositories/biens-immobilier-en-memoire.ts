import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";
import { raisonRefusDocument, raisonRefusImage } from "@/domaine/media";
import {
  raisonRefusPublicationBien,
  trierBiens,
} from "@/domaine/immobilier";

import { schemaIdentifiant } from "@/schemas/base";
import {
  schemaBienImmobilier,
  schemaSaisieBien,
  schemaSaisieCreationBien,
} from "@/schemas/immobilier";

import { ErreurRepository } from "./erreur-repository";

import type { CibleDocument, CibleImage } from "@/domaine/media";
import type { BienImmobilier, SaisieBien } from "@/schemas/immobilier";

/**
 * Dépendances inter-entités du magasin des biens.
 *
 * Un bien ne connaît ni la médiathèque ni les compteurs d'usages : il reçoit
 * de quoi répondre aux trois questions qui engagent un média. En Phase 6, ces
 * réponses viendront des clés étrangères et des triggers du service ; ici,
 * elles sont injectées pour que le magasin reste testable seul.
 */
export interface DependancesBiens {
  mediaPourImage: (id: string) => CibleImage | null;
  mediaPourDocument: (id: string) => CibleDocument | null;
  /** Ajuste le compteur d'usages du média : +1 à la pose, −1 au retrait. */
  ajusterUtilisation: (mediaId: string, delta: 1 | -1) => void;
}

/**
 * Magasin en mémoire des biens immobiliers (cahier §22).
 *
 * Il reproduit ce que fera le service : il valide ses entrées et refuse avec le
 * code d'erreur qui correspondra à la réponse HTTP. Quatre invariants y sont
 * tenus : la référence est unique globalement, la couverture et la galerie ne
 * désignent que des images prêtes et non archivées, les documents juridiques
 * ne désignent que des documents prêts, et une publication a toujours une
 * couverture. Les usages des médias suivent les compositions.
 */
export class BiensImmobilierEnMemoire {
  private readonly biens: BienImmobilier[];
  private readonly dependances: DependancesBiens;

  constructor(source: readonly BienImmobilier[], dependances: DependancesBiens) {
    this.biens = source.map((bien) => schemaBienImmobilier.parse(bien));
    this.dependances = dependances;
  }

  /** Biens triés : dernière modification d'abord, titre en départage. */
  async lister(): Promise<BienImmobilier[]> {
    return copier(trierBiens(this.biens));
  }

  /**
   * Création d'un bien, toujours en brouillon.
   *
   * Publier n'est jamais un effet de bord de la création : un bien engage un
   * prix et une promesse de livraison, et reste un geste délibéré depuis la
   * liste, une fois la fiche enregistrée.
   */
  async creer(saisie: unknown): Promise<BienImmobilier> {
    const valide = schemaSaisieCreationBien.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    this.verifierReferences(donnees);
    this.refuserUnicite(donnees.reference, null);

    const maintenant = new Date().toISOString();
    const cree = schemaBienImmobilier.parse({
      id: crypto.randomUUID(),
      ...donnees,
      nbVentes: 0,
      statut: "BROUILLON",
      publieLe: null,
      creeLe: maintenant,
      misAJourLe: maintenant,
      supprimeLe: null,
    } satisfies BienImmobilier);

    this.biens.push(cree);
    this.noterComposition(
      null, [], [],
      cree.couvertureMediaId, cree.galerie, cree.documentsJuridiques
    );
    return copier(cree);
  }

  /**
   * Enregistrement des champs éditables.
   *
   * Ni la référence, ni le statut, ni les ventes ne sont dans la saisie : ils
   * appartiennent au service. L'identifiant n'est jamais réécrit.
   */
  async modifier(id: unknown, saisie: unknown): Promise<BienImmobilier> {
    const bien = this.trouver(id);

    const valide = schemaSaisieBien.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    if (bien.statut === "ARCHIVE") {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "Ce bien est archivé : il ne se modifie plus."
      );
    }

    this.verifierReferences(donnees);

    const maintenant = new Date().toISOString();
    const modifie = schemaBienImmobilier.parse({
      ...bien,
      ...donnees,
      reference: bien.reference,
      statut: bien.statut,
      publieLe: bien.publieLe,
      supprimeLe: bien.supprimeLe,
      misAJourLe: maintenant,
    } satisfies BienImmobilier);

    const index = this.biens.findIndex((candidat) => candidat.id === bien.id);
    this.biens[index] = modifie;
    this.noterComposition(
      bien.couvertureMediaId,
      bien.galerie,
      bien.documentsJuridiques,
      modifie.couvertureMediaId,
      modifie.galerie,
      modifie.documentsJuridiques
    );
    return copier(modifie);
  }

  /** Publie un bien valide et horodate la publication. */
  async publier(id: string): Promise<BienImmobilier> {
    const bien = this.trouver(id);

    const refus = raisonRefusPublicationBien({
      statut: bien.statut,
      titre: bien.titre,
      typeTransaction: bien.typeTransaction,
      localisation: bien.localisation,
      prixFcfa: bien.prixFcfa,
      couvertureMediaId: bien.couvertureMediaId,
    });
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const maintenant = new Date().toISOString();
    const publie = schemaBienImmobilier.parse({
      ...bien,
      statut: "PUBLIE",
      publieLe: maintenant,
      misAJourLe: maintenant,
    } satisfies BienImmobilier);

    const index = this.biens.findIndex((candidat) => candidat.id === bien.id);
    this.biens[index] = publie;
    return copier(publie);
  }

  /** Retire le bien des annonces et efface la date de publication. */
  async depublier(id: string): Promise<BienImmobilier> {
    const bien = this.trouver(id);

    const maintenant = new Date().toISOString();
    const depublie = schemaBienImmobilier.parse({
      ...bien,
      statut: "BROUILLON",
      publieLe: null,
      misAJourLe: maintenant,
    } satisfies BienImmobilier);

    const index = this.biens.findIndex((candidat) => candidat.id === bien.id);
    this.biens[index] = depublie;
    return copier(depublie);
  }

  /** Archivage doux : la fiche reste consultable, elle perd son statut éditorial. */
  async archiver(id: string): Promise<BienImmobilier> {
    const bien = this.trouver(id);

    const maintenant = new Date().toISOString();
    const archive = schemaBienImmobilier.parse({
      ...bien,
      statut: "ARCHIVE",
      publieLe: null,
      supprimeLe: maintenant,
      misAJourLe: maintenant,
    } satisfies BienImmobilier);

    const index = this.biens.findIndex((candidat) => candidat.id === bien.id);
    this.biens[index] = archive;
    return copier(archive);
  }

  /** Vérifie que chaque média référencé existe et peut servir à l'usage visé. */
  private verifierReferences(saisie: SaisieBien): void {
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

    for (const id of saisie.documentsJuridiques) {
      const media = this.dependances.mediaPourDocument(id);
      if (media === null) {
        throw new ErreurRepository(
          "VALIDATION_ERROR",
          "Le document juridique choisi n'existe pas dans la médiathèque."
        );
      }
      const refus = raisonRefusDocument(media);
      if (refus !== null) {
        throw new ErreurRepository("VALIDATION_ERROR", refus);
      }
    }
  }

  /** Refuse si la référence est déjà prise, en nommant le bien occupant. */
  private refuserUnicite(reference: string, idExclu: string | null): void {
    const occupant = this.biens.find(
      (candidat) => candidat.reference === reference && candidat.id !== idExclu
    );
    if (occupant) {
      throw new ErreurRepository(
        "CONFLICT",
        `La référence « ${reference} » est déjà utilisée par le bien « ${occupant.titre} ».`
      );
    }
  }

  /**
   * Applique le delta d'usages des médias qui changent.
   *
   * Le calcul se fait sur des ensembles : une image qui passe de la couverture
   * à la galerie reste utilisée une fois, et ne doit ni décrémenter ni
   * incrémenter le compteur. Les documents juridiques comptent aussi.
   */
  private noterComposition(
    ancienneCouverture: string | null,
    ancienneGalerie: readonly string[],
    anciensDocuments: readonly string[],
    nouvelleCouverture: string | null,
    nouvelleGalerie: readonly string[],
    nouveauxDocuments: readonly string[]
  ): void {
    const anciennes = new Set<string>();
    if (ancienneCouverture !== null) anciennes.add(ancienneCouverture);
    for (const id of ancienneGalerie) anciennes.add(id);
    for (const id of anciensDocuments) anciennes.add(id);

    const nouvelles = new Set<string>();
    if (nouvelleCouverture !== null) nouvelles.add(nouvelleCouverture);
    for (const id of nouvelleGalerie) nouvelles.add(id);
    for (const id of nouveauxDocuments) nouvelles.add(id);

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

  /** Résolution d'un identifiant. */
  private trouver(id: unknown): BienImmobilier {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de bien invalide.");
    }

    const bien = this.biens.find((candidat) => candidat.id === id);
    if (!bien) {
      throw new ErreurRepository("NOT_FOUND", "Ce bien n'existe pas.");
    }
    return bien;
  }
}

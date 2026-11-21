import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";
import { raisonRefusImage } from "@/domaine/media";
import {
  raisonRefusPublicationProduit,
  trierProduits,
} from "@/domaine/ebenisterie";

import { schemaIdentifiant } from "@/schemas/base";
import {
  schemaProduitEbenisterie,
  schemaSaisieCreationProduit,
  schemaSaisieProduit,
} from "@/schemas/ebenisterie";

import { ErreurRepository } from "./erreur-repository";

import type { CibleImage } from "@/domaine/media";
import type { ProduitEbenisterie, SaisieCreationProduit } from "@/schemas/ebenisterie";

/**
 * Dépendances inter-entités du magasin.
 *
 * L'ébénisterie ne connaît pas la médiathèque : elle reçoit de quoi répondre à
 * la question qui engage une autre entité — cette image existe-t-elle et peut-
 * elle servir ? En Phase 6, la réponse viendra des clés étrangères du service ;
 * ici, elle est injectée pour que le magasin reste testable seul.
 */
export interface DependancesProduits {
  mediaPourImage: (id: string) => CibleImage | null;
  /** Ajuste le compteur d'usages du média : +1 à la pose, −1 au retrait. */
  ajusterUtilisation: (mediaId: string, delta: 1 | -1) => void;
}

/**
 * Magasin en mémoire de l'ébénisterie (cahier §21).
 *
 * Il reproduit ce que fera le service : il valide ses entrées et refuse avec le
 * code d'erreur qui correspondra à la réponse HTTP. Invariants tenus : la
 * référence est unique globalement, la couverture et la galerie ne désignent
 * que des images prêtes et non archivées, une publication a toujours une
 * couverture, et les usages des médias suivent les compositions.
 */
export class ProduitsEbenisterieEnMemoire {
  private readonly produits: ProduitEbenisterie[];
  private readonly dependances: DependancesProduits;

  constructor(
    source: readonly ProduitEbenisterie[],
    dependances: DependancesProduits
  ) {
    this.produits = source.map((produit) => schemaProduitEbenisterie.parse(produit));
    this.dependances = dependances;
  }

  /** Produits triés : dernière modification d'abord, nom en départage. */
  async lister(): Promise<ProduitEbenisterie[]> {
    return copier(trierProduits(this.produits));
  }

  /**
   * Création d'un produit, toujours en brouillon.
   * Publier n'est jamais un effet de bord de la création : une fiche vendue
   * engage l'image et le prix de l'atelier, et reste un geste délibéré depuis
   * la liste.
   */
  async creer(saisie: unknown): Promise<ProduitEbenisterie> {
    const valide = schemaSaisieCreationProduit.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    this.verifierReferences(donnees);
    this.refuserUnicite(donnees.reference, null);

    const maintenant = new Date().toISOString();
    const cree = schemaProduitEbenisterie.parse({
      id: crypto.randomUUID(),
      ...donnees,
      nbVentes: 0,
      statut: "BROUILLON",
      publieLe: null,
      creeLe: maintenant,
      misAJourLe: maintenant,
      supprimeLe: null,
    } satisfies ProduitEbenisterie);

    this.produits.push(cree);
    this.noterImages(null, [], cree.couvertureMediaId, cree.galerie);
    return copier(cree);
  }

  /**
   * Enregistrement des champs éditables.
   * Ni la référence, ni le statut, ni les ventes ne sont dans la saisie : ils
   * ne peuvent donc pas changer au détour d'un formulaire.
   */
  async modifier(id: unknown, saisie: unknown): Promise<ProduitEbenisterie> {
    const produit = this.trouver(id);
    if (produit.statut === "ARCHIVE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce produit est archivé : il ne se modifie plus, il se consulte."
      );
    }

    const valide = schemaSaisieProduit.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    this.verifierReferences({ ...donnees, reference: produit.reference });

    const ancienneCouverture = produit.couvertureMediaId;
    const ancienneGalerie = [...produit.galerie];

    produit.nom = donnees.nom;
    produit.essenceBois = donnees.essenceBois;
    produit.prixFcfa = donnees.prixFcfa;
    produit.longueurCm = donnees.longueurCm;
    produit.largeurCm = donnees.largeurCm;
    produit.hauteurCm = donnees.hauteurCm;
    produit.description = donnees.description;
    produit.options = [...donnees.options];
    produit.couvertureMediaId = donnees.couvertureMediaId;
    produit.galerie = [...donnees.galerie];
    produit.misAJourLe = new Date().toISOString();

    this.noterImages(
      ancienneCouverture,
      ancienneGalerie,
      produit.couvertureMediaId,
      produit.galerie
    );
    return copier(produit);
  }

  /** Publie un produit valide et horodate la publication. */
  async publier(id: unknown): Promise<ProduitEbenisterie> {
    const produit = this.trouver(id);
    if (produit.statut === "PUBLIE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce produit est déjà publié : le publier encore ne changerait rien."
      );
    }

    const refus = raisonRefusPublicationProduit(produit);
    if (refus !== null) {
      throw new ErreurRepository("CONFLICT", refus);
    }

    produit.statut = "PUBLIE";
    produit.publieLe = new Date().toISOString();
    produit.misAJourLe = produit.publieLe;
    return copier(produit);
  }

  /** Retire le produit du site public et efface la date de publication. */
  async depublier(id: unknown): Promise<ProduitEbenisterie> {
    const produit = this.trouver(id);
    if (produit.statut !== "PUBLIE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce produit n'est pas publié : le dépublier ne changerait rien."
      );
    }

    produit.statut = "BROUILLON";
    produit.publieLe = null;
    produit.misAJourLe = new Date().toISOString();
    return copier(produit);
  }

  /**
   * Archivage doux, définitif dans cette version.
   * La fiche reste consultable ; elle perd son statut éditorial. Les images ne
   * sont pas libérées : la référence subsiste, comme le fera le service.
   */
  async archiver(id: unknown): Promise<ProduitEbenisterie> {
    const produit = this.trouver(id);
    if (produit.statut === "ARCHIVE") {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce produit est déjà archivé : il est conservé pour consultation."
      );
    }

    produit.statut = "ARCHIVE";
    produit.publieLe = null;
    produit.supprimeLe = new Date().toISOString();
    produit.misAJourLe = produit.supprimeLe;
    return copier(produit);
  }

  /**
   * Vérifie qu'une saisie ne référence que des images connues et utilisables.
   * Un formulaire peut toujours envoyer un identifiant périmé — une image
   * archivée dans un autre onglet — et le service ne doit pas le croire sur
   * parole.
   */
  private verifierReferences(saisie: SaisieCreationProduit): void {
    if (
      saisie.couvertureMediaId !== null
    ) {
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
  }

  /** Refuse si la référence est déjà prise, en nommant le produit occupant. */
  private refuserUnicite(reference: string, idExclu: string | null): void {
    const occupant = this.produits.find(
      (candidat) => candidat.reference === reference && candidat.id !== idExclu
    );
    if (occupant) {
      throw new ErreurRepository(
        "CONFLICT",
        `La référence « ${reference} » est déjà utilisée par le produit « ${occupant.nom} ».`
      );
    }
  }

  /**
   * Applique le delta d'usages des images qui changent.
   * Le calcul se fait sur des ensembles : une image qui passe de la couverture
   * à la galerie reste utilisée une fois, et ne doit ni décrémenter ni
   * incrémenter le compteur. L'archivage ne passe pas par ici.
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
   * Le format est vérifié avant la recherche : une entrée mal formée est une
   * requête invalide (400), pas une absence (404).
   */
  private trouver(id: unknown): ProduitEbenisterie {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de produit invalide.");
    }

    const produit = this.produits.find((candidat) => candidat.id === id);
    if (!produit) {
      throw new ErreurRepository("NOT_FOUND", "Ce produit n'existe pas.");
    }
    return produit;
  }
}

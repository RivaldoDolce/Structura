import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";
import {
  cleStockage,
  raisonRefusAlt,
  raisonRefusArchivage,
  raisonRefusFichier,
  trierMedias,
} from "@/domaine/media";

import { schemaIdentifiant } from "@/schemas/base";
import {
  schemaMediaAsset,
  schemaSaisieEditionMedia,
  schemaSaisieImportMedia,
} from "@/schemas/media";

import { ErreurRepository } from "./erreur-repository";

import type { FichierSoumis } from "@/domaine/media";
import type { MediaAsset, SaisieImportMedia } from "@/schemas/media";

/**
 * Magasin en mémoire des médias.
 *
 * Il reproduit ce que fera le service : il **valide ses entrées** et **refuse**
 * avec le code d'erreur qui correspondra à la réponse HTTP. Un mock qui accepte
 * tout laisserait passer des écrans qui ne fonctionneront qu'en Phase 6 — et le
 * jour où l'API les refusera, on découvrira que l'écran n'était pas prêt.
 *
 * Ce que le magasin ne fait pas, et n'annonce pas : aucun fichier n'est
 * stocké. Un actif importé n'a pas d'URL publique, et l'écran le dit par sa
 * planche technique au lieu d'afficher une vignette d'emprunt.
 */
export class MediasEnMemoire {
  private readonly medias: MediaAsset[];

  constructor(source: readonly MediaAsset[]) {
    this.medias = source.map((media) => schemaMediaAsset.parse(media));
  }

  /** Actifs triés : import le plus récent d'abord, nom en départage (M10). */
  async lister(): Promise<MediaAsset[]> {
    return copier(trierMedias(this.medias));
  }

  /**
   * Faits d'un média nécessaires pour juger une image éditoriale, ou `null`.
   *
   * Les magasins des contenus et du portfolio appliquent eux-mêmes la règle du
   * domaine : ce qui se décide (image, prête, non archivée) reste écrit une
   * seule fois.
   */
  pourImage(id: string): Pick<MediaAsset, "mimeType" | "statut"> | null {
    return this.pourMedia(id);
  }

  /**
   * Faits d'un média nécessaires pour juger un fichier complet, ou `null`.
   *
   * Le fichier complet d'un plan est un document : la question est la même que
   * pour une image — existe-t-il, est-il prêt, n'est-il pas archivé — mais la
   * règle du domaine qui tranche n'est pas la même. Le magasin ne porte donc
   * aucune décision, seulement les faits.
   */
  pourDocument(id: string): Pick<MediaAsset, "mimeType" | "statut"> | null {
    return this.pourMedia(id);
  }

  private pourMedia(id: string): Pick<MediaAsset, "mimeType" | "statut"> | null {
    const media = this.medias.find((candidat) => candidat.id === id);
    return media ? { mimeType: media.mimeType, statut: media.statut } : null;
  }

  /**
   * Ajuste le compteur d'usages d'un média référencé par une composition.
   *
   * Le compteur ne descend jamais sous zéro : un double retrait serait un
   * défaut de programmation, pas un usage négatif. La date de modification
   * n'est pas touchée — le compteur est une projection, pas une écriture
   * éditoriale sur le fichier.
   */
  ajusterUtilisations(id: string, delta: 1 | -1): void {
    const media = this.medias.find((candidat) => candidat.id === id);
    if (!media) {
      throw new ErreurRepository("NOT_FOUND", "Ce média n'existe pas.");
    }
    media.nbUtilisations = Math.max(0, media.nbUtilisations + delta);
  }

  /**
   * Import d'un lot, **atomique** (§M1).
   *
   * Tout est vérifié avant la moindre écriture : un fichier refusé refuse le
   * lot entier, en le nommant. Un import à moitié réussi laisserait l'opérateur
   * devant une grille qui ne correspond pas à ce qu'il a déposé.
   */
  async importer(saisies: unknown): Promise<MediaAsset[]> {
    const lot = Array.isArray(saisies) ? saisies : [];
    if (lot.length === 0) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "Aucun fichier déposé : il n'y a rien à importer."
      );
    }
    const apercus = lot.map(apercuDepot);

    // Admission fichier par fichier : c'est la règle du domaine qui écrit le
    // refus, parce qu'elle seule nomme le format, l'extension et le poids. Le
    // message ajoute le fichier fautif — un refus anonyme ne se corrige pas.
    for (const [index, apercu] of apercus.entries()) {
      const refus = raisonRefusFichier(apercu);
      if (refus !== null) {
        throw new ErreurRepository(
          "VALIDATION_ERROR",
          `Import refusé — ${designerFichier(apercu.nomFichier, index)} : ${refus}`
        );
      }
    }

    // Deux fichiers du même lot ne peuvent pas viser le même emplacement : la
    // désambiguïsation (`croquis-2.svg`) est réservée à ce qui est déjà rangé
    // dans la bibliothèque, sinon l'opérateur ne saurait pas quel fichier il a
    // réellement importé.
    const emplacements = new Map<string, string>();
    for (const [index, apercu] of apercus.entries()) {
      const cle = cleStockage(apercu.dossier, apercu.nomFichier).toLocaleLowerCase("fr");
      const deja = emplacements.get(cle);
      if (deja !== undefined) {
        throw new ErreurRepository(
          "VALIDATION_ERROR",
          `Deux fichiers du même nom visent le même emplacement : « ${deja} » et ` +
            `« ${apercu.nomFichier.trim()} ». Importez-les l'un après l'autre ou renommez-en un.`
        );
      }
      emplacements.set(cle, apercu.nomFichier.trim() || `fichier ${index + 1}`);
    }

    // Forme complète : alternative, dimensions, dossier.
    const valide = schemaSaisieImportMedia.array().safeParse(lot);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }

    // Écriture : plus rien ne peut refuser après ce point.
    const maintenant = new Date().toISOString();
    const occupees = new Set(this.medias.map((media) => media.storageKey));
    const crees = valide.data.map((saisie) => {
      const cle = cleLibre(occupees, saisie.dossier, saisie.nomFichier);
      occupees.add(cle);
      return schemaMediaAsset.parse(actifImporte(saisie, cle, maintenant));
    });

    this.medias.push(...crees);
    return copier(crees);
  }

  /**
   * Enregistre les métadonnées éditables, jamais le fichier.
   *
   * Ni la clé de stockage, ni le poids, ni les dimensions ne sont dans la
   * saisie : ce sont des faits mesurés sur le fichier, pas des champs de
   * formulaire. Le rangement change de dossier d'affichage, pas d'emplacement
   * de stockage — déplacer un fichier est une opération du service.
   */
  async modifier(id: unknown, saisie: unknown): Promise<MediaAsset> {
    const media = this.trouver(id);
    if (media.supprimeLe !== null) {
      throw new ErreurRepository(
        "CONFLICT",
        "Ce média est archivé : il ne se modifie plus, il se consulte."
      );
    }

    const valide = schemaSaisieEditionMedia.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository("VALIDATION_ERROR", premierProbleme(valide.error.issues));
    }
    const donnees = valide.data;

    // Une image sans alternative n'est pas publiable (§7, RGAA) : le refus est
    // celui du domaine, pas une seconde règle écrite ici.
    const refus = raisonRefusAlt(media.mimeType, donnees.altText);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    media.titre = donnees.titre;
    media.altText = donnees.altText;
    media.legende = donnees.legende;
    media.dossier = donnees.dossier;
    media.pointFocalX = donnees.pointFocalX;
    media.pointFocalY = donnees.pointFocalY;
    media.misAJourLe = new Date().toISOString();
    return copier(media);
  }

  /**
   * Archivage doux (§M6).
   *
   * La ligne reste consultable ; elle perd sa validité de publication. Le refus
   * quand le média sert ailleurs vient du domaine, avec le nombre d'usages :
   * retirer un fichier utilisé casserait l'affichage d'autres contenus.
   */
  async archiver(id: unknown): Promise<MediaAsset> {
    const media = this.trouver(id);

    const refus = raisonRefusArchivage(media);
    if (refus !== null) {
      throw new ErreurRepository("CONFLICT", refus);
    }

    media.statut = "ARCHIVED";
    media.supprimeLe = new Date().toISOString();
    media.misAJourLe = media.supprimeLe;
    return copier(media);
  }

  /**
   * Résolution d'un identifiant.
   *
   * Le format est vérifié avant la recherche : une entrée mal formée est une
   * requête invalide (400), pas une absence (404). Confondre les deux ferait
   * croire à l'opérateur qu'un média a disparu alors que sa requête était
   * fausse.
   */
  private trouver(id: unknown): MediaAsset {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de média invalide.");
    }

    const media = this.medias.find((candidate) => candidate.id === id);
    if (!media) {
      throw new ErreurRepository("NOT_FOUND", "Ce média n'existe pas.");
    }
    return media;
  }
}

/** Champs d'admission d'un dépôt, lus sans supposer la forme de l'entrée. */
interface ApercuDepot extends FichierSoumis {
  dossier: string | null;
}

function apercuDepot(brut: unknown): ApercuDepot {
  const source = (typeof brut === "object" && brut !== null ? brut : {}) as Record<string, unknown>;
  return {
    nomFichier: typeof source.nomFichier === "string" ? source.nomFichier : "",
    mimeType: typeof source.mimeType === "string" ? source.mimeType : "",
    tailleOctets: typeof source.tailleOctets === "number" ? source.tailleOctets : Number.NaN,
    dossier: typeof source.dossier === "string" ? source.dossier : null,
  };
}

/** Désigne le fichier fautif d'un refus ; un dépôt illisible s'annonce par son rang. */
function designerFichier(nomFichier: string, index: number): string {
  const nom = nomFichier.trim();
  return nom.length > 0 ? `« ${nom} »` : `fichier ${index + 1}`;
}

/**
 * Première clé de stockage libre pour un nom donné.
 *
 * L'unicité est vérifiée sur l'ensemble du magasin, pas seulement sur le
 * dossier : deux fichiers de même nom dans deux dossiers restent deux lignes
 * distinctes, et le suffixe ne s'ajoute que lorsque l'emplacement est pris.
 */
function cleLibre(occupees: ReadonlySet<string>, dossier: string | null, nomFichier: string): string {
  let rang = 1;
  let cle = cleStockage(dossier, nomFichier);
  while (occupees.has(cle)) {
    rang += 1;
    cle = cleStockage(dossier, nomFichier, `-${rang}`);
  }
  return cle;
}

/**
 * Fiche d'un actif qui vient d'être importé.
 *
 * `publicUrl` reste `null` : la session ne stocke rien, et prétendre le
 * contraire afficherait une vignette qui n'existe pas. Le statut est `READY`
 * parce qu'il n'y a ici aucune file de traitement à attendre ; la Phase 6
 * renverra `PENDING` puis `READY` par le pipeline média.
 */
function actifImporte(
  saisie: SaisieImportMedia,
  storageKey: string,
  maintenant: string
): MediaAsset {
  return {
    id: crypto.randomUUID(),
    storageKey,
    publicUrl: null,
    nomFichier: saisie.nomFichier,
    mimeType: saisie.mimeType,
    tailleOctets: saisie.tailleOctets,
    largeur: saisie.largeur,
    hauteur: saisie.hauteur,
    altText: saisie.altText,
    titre: null,
    legende: null,
    dossier: saisie.dossier,
    pointFocalX: null,
    pointFocalY: null,
    statut: "READY",
    nbUtilisations: 0,
    creeLe: maintenant,
    misAJourLe: maintenant,
    supprimeLe: null,
  };
}

import { randomUUID } from "node:crypto";

import type { AuditJournal } from "@/backend/audit/journal";
import { ApiError } from "@/backend/core/errors";
import { isUuid } from "@/backend/core/validation";
import { LIMITES } from "@/shared/constants/limites";

import { assainirNomAffichage, detecterMime, extensionAutorisee } from "./schema";

/** Bornes partagées avec le front : une seule source de vérité. */
const TAILLE_PIECE_MAX = LIMITES.devis.taillePieceMax;
const PIECES_MAX = LIMITES.devis.piecesMax;
/** Une pièce orpheline non rattachée expire après 24 h (purge cron). */
export const FENETRE_LIAISON_HEURES = 24;

export interface FichierRecord {
  id: string;
  nomOriginal: string;
  cheminStocke: string;
  mime: string;
  taille: number;
}

export interface FichierRepository {
  creer(input: {
    nomOriginal: string;
    cheminStocke: string;
    mime: string;
    taille: number;
  }): Promise<FichierRecord>;
  /**
   * Rattache des pièces orphelines à un devis. La mise à jour est conditionnée
   * : la pièce doit être libre (`devis_id` nul) et récente. Le dépôt renvoie le
   * nombre effectivement rattaché — le service le compare à la demande.
   */
  lierAuDevis(input: { devisId: string; ids: string[]; depuis: Date }): Promise<number>;
  compterParDevis(devisId: string): Promise<number>;
}

/** Stockage binaire privé : injecté pour que le service reste testable. */
export interface StockagePieces {
  ecrire(cheminRelatif: string, octets: Uint8Array): Promise<void>;
  supprimer(cheminRelatif: string): Promise<void>;
}

export interface FichierServiceDependencies {
  repository: FichierRepository;
  stockage: StockagePieces;
  audit: AuditJournal;
  now?: () => Date;
}

export interface PieceDeposee {
  id: string;
  nom: string;
  taille: number;
}

/**
 * Pièces jointes d'une demande de devis.
 *
 * Barrières : taille vérifiée avant lecture complète (la route borne le flux),
 * type réel décidé par les octets magiques — jamais par le client —, nom
 * d'affichage aseptisé, chemin de stockage aléatoire dans un répertoire privé.
 * Un fichier refusé ne laisse rien sur le disque.
 */
export function createFichierService(dependencies: FichierServiceDependencies) {
  const now = dependencies.now ?? (() => new Date());

  async function enregistrer(input: {
    nomFourni: string | null;
    octets: Uint8Array;
    trace?: { requestId: string | null };
  }): Promise<PieceDeposee> {
    if (input.octets.byteLength === 0) {
      throw new ApiError("VALIDATION", "Le fichier est vide.", 400);
    }
    if (input.octets.byteLength > TAILLE_PIECE_MAX) {
      throw new ApiError("CHARGE_TROP_VOLUMINEUSE", "La pièce dépasse 10 Mo.", 413);
    }

    // Le type est lu dans le contenu, pas dans le nom ni dans l'en-tête.
    const mime = detecterMime(input.octets);
    if (!mime) {
      throw new ApiError(
        "VALIDATION",
        "Format non accepté. Seuls PDF, PNG, JPEG et WEBP sont autorisés.",
        415
      );
    }

    const id = randomUUID();
    const cheminStocke = `fichiers-devis/${id}.${extensionAutorisee(mime)}`;
    await dependencies.stockage.ecrire(cheminStocke, input.octets);

    let record: FichierRecord;
    try {
      record = await dependencies.repository.creer({
        nomOriginal: assainirNomAffichage(input.nomFourni ?? ""),
        cheminStocke,
        mime,
        taille: input.octets.byteLength,
      });
    } catch (error) {
      // L'écriture a réussi mais la trace est refusée : ne pas laisser un
      // fichier orphelin sur le disque.
      await dependencies.stockage.supprimer(cheminStocke).catch(() => undefined);
      throw error;
    }

    await dependencies.audit.record({
      action: "devis.piece",
      actorId: null,
      entity: "fichier_devis",
      entityId: record.id,
      after: { mime: record.mime, taille: record.taille },
      ip: null,
      userAgent: null,
      requestId: input.trace?.requestId ?? null,
    });

    return { id: record.id, nom: record.nomOriginal, taille: record.taille };
  }

  /** Rattache un lot de pièces à un devis nouvellement créé. */
  async function lierAuDevis(devisId: string, ids: readonly string[]): Promise<void> {
    if (ids.length > PIECES_MAX) {
      throw new ApiError("VALIDATION", `Au maximum ${PIECES_MAX} pièces par demande.`, 400);
    }
    if (ids.length === 0) {
      return;
    }
    if (!ids.every((id) => isUuid(id))) {
      throw new ApiError("VALIDATION", "Pièce invalide.", 400);
    }

    const depuis = new Date(now().getTime() - FENETRE_LIAISON_HEURES * 60 * 60 * 1000);
    const rattaches = await dependencies.repository.lierAuDevis({
      devisId,
      ids: [...ids],
      depuis,
    });
    if (rattaches !== ids.length) {
      // Toute pièce manquante, déjà utilisée ou expirée invalide le lot entier :
      // la demande n'ira pas au back-office avec un dossier incomplet.
      throw new ApiError("VALIDATION", "Certaines pièces jointes sont invalides ou expirées.", 400);
    }
  }

  async function compterParDevis(devisId: string): Promise<number> {
    return dependencies.repository.compterParDevis(devisId);
  }

  return { enregistrer, lierAuDevis, compterParDevis };
}

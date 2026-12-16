import { randomBytes } from "node:crypto";

import type { AuditJournal } from "@/backend/audit/journal";
import { ApiError } from "@/backend/core/errors";
import { isUuid } from "@/backend/core/validation";
import { generateOpaqueToken, hashToken } from "@/backend/security/tokens";
import { LIMITES } from "@/shared/constants/limites";

import { devisRequestSchema, type DevisRequest } from "./schema";

const ALPHABET_REFERENCE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LONGUEUR_SUFFIXE = 8;
const TENTATIVES_REFERENCE = 3;
const JOUR_MS = 24 * 60 * 60 * 1000;
const DUREE_JETON_MS = 7 * JOUR_MS;

export type DevisPayload = Omit<DevisRequest, "siteWeb">;

export interface QuoteRepository {
  create(input: {
    reference: string;
    request: DevisPayload;
    expiresAt: Date;
    claim: { tokenHash: string; expiresAt: Date };
  }): Promise<{ id: string }>;
}

/** Signale une collision de reference, seul cas ou une nouvelle tentative est utile. */
export class QuoteReferenceConflict extends Error {
  constructor() {
    super("Reference de devis deja utilisee.");
    this.name = "QuoteReferenceConflict";
  }
}

/** Reference lisible, non sequentielle, a 40 bits d entropie effective. */
export function generateQuoteReference(date: Date): string {
  const annee = date.getUTCFullYear();
  const mois = String(date.getUTCMonth() + 1).padStart(2, "0");
  const octets = randomBytes(LONGUEUR_SUFFIXE);
  let suffixe = "";
  for (let index = 0; index < LONGUEUR_SUFFIXE; index += 1) {
    suffixe += ALPHABET_REFERENCE[octets[index] % ALPHABET_REFERENCE.length];
  }
  return "DV-" + annee + mois + "-" + suffixe;
}

export interface QuoteSubmission {
  request: DevisRequest;
  ip: string | null;
  userAgent: string | null;
  requestId: string | null;
}

export interface QuoteSubmissionResult {
  ignored: boolean;
  reference: string;
  claimToken: string | null;
}

export interface QuoteServiceDependencies {
  repository: QuoteRepository;
  audit: AuditJournal;
  pepper: string;
  now?: () => Date;
  claimTtlMs?: number;
  /** Service des pièces jointes : optionnel, les demandes sans fichier passent sans. */
  pieces?: {
    lierAuDevis(devisId: string, ids: readonly string[]): Promise<void>;
  };
  /** Frais de dossier facturés à la demande (en FCFA), imposés par le serveur. */
  fraisDemande?: number;
}

export function createQuoteService(dependencies: QuoteServiceDependencies) {
  const now = dependencies.now ?? (() => new Date());
  const dureeJeton = dependencies.claimTtlMs ?? DUREE_JETON_MS;

  async function submit(input: QuoteSubmission): Promise<QuoteSubmissionResult> {
    const analyse = devisRequestSchema.safeParse(input.request);
    if (!analyse.success) {
      throw new ApiError("VALIDATION", "Certaines informations sont invalides.", 400);
    }
    const { siteWeb, ...request } = analyse.data;
    const referenceAffichee = generateQuoteReference(now());

    if (siteWeb && siteWeb.trim().length > 0) {
      await dependencies.audit.record({
        action: "devis.piege",
        actorId: null,
        entity: "devis",
        entityId: null,
        after: { type: request.type },
        ip: input.ip,
        userAgent: input.userAgent,
        requestId: input.requestId,
      });
      return { ignored: true, reference: referenceAffichee, claimToken: null };
    }

    const claimToken = generateOpaqueToken();
    const tokenHash = hashToken(claimToken, dependencies.pepper);
    const instant = now();
    const expiresAt = new Date(instant.getTime() + LIMITES.devis.dureeValidite * JOUR_MS);
    const claimExpiresAt = new Date(instant.getTime() + dureeJeton);

    for (let tentative = 0; tentative < TENTATIVES_REFERENCE; tentative += 1) {
      const reference = generateQuoteReference(instant);
      try {
        const cree = await dependencies.repository.create({
          reference,
          request,
          expiresAt,
          claim: { tokenHash, expiresAt: claimExpiresAt },
        });
        if (!isUuid(cree.id)) {
          throw new ApiError("INTERNE", "Identifiant de devis invalide.", 500);
        }
        // Les pièces référencent des dépôts déjà effectués : le rattachement
        // a lieu une fois le devis créé. Une pièce invalide ou expirée rejette
        // la demande entière — pas de dossier incomplet côté back-office.
        const pieces = request.details?.pieces;
        if (pieces && pieces.length > 0) {
          await dependencies.pieces?.lierAuDevis(cree.id, pieces);
        }
        await dependencies.audit.record({
          action: "devis.cree",
          actorId: null,
          entity: "devis",
          entityId: cree.id,
          after: { type: request.type, reference },
          ip: input.ip,
          userAgent: input.userAgent,
          requestId: input.requestId,
        });
        return { ignored: false, reference, claimToken };
      } catch (error) {
        if (error instanceof QuoteReferenceConflict) {
          if (tentative < TENTATIVES_REFERENCE - 1) {
            continue;
          }
          break;
        }
        throw error;
      }
    }

    throw new ApiError("CONFLIT", "Impossible de générer une référence unique.", 409);
  }

  return { submit };
}

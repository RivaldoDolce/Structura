import { createHmac, randomBytes } from "node:crypto";

import { isUuid } from "@/backend/core/validation";

export const CLAIM_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const MAX_TOKEN_LENGTH = 512;

export type ClaimStatus = "linked" | "expired" | "unknown" | "already_used" | "conflict";

export interface ClaimResult {
  status: ClaimStatus;
  devisId: string | null;
}

export interface ClaimStore {
  consume(tokenHash: string, profileId: string, now: Date): Promise<ClaimResult>;
}

export interface QuoteClaimOptions {
  pepper: string;
  now?: () => Date;
}

/** 256 bits d entropie cryptographique, encodés en base64url sans padding. */
export function generateOpaqueToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * Empreinte HMAC : le jeton brut ne touche jamais la base. Le secret lie
 * l empreinte au deploiement et rend une fuite de base inexploitable seule.
 */
export function hashToken(token: string, pepper: string): string {
  if (typeof token !== "string" || token.length === 0 || token.length > MAX_TOKEN_LENGTH) {
    throw new Error("Jeton invalide.");
  }
  return createHmac("sha256", pepper).update(token).digest("hex");
}

/**
 * Consommation des jetons de réclamation d un devis anonyme. L émission reste
 * dans le service de devis, qui crée le devis et son empreinte dans la même
 * transaction. La consommation est atomique côté magasin : un jeton ne peut
 * relier qu un seul compte, une seule fois.
 */
export class QuoteClaimService {
  private readonly now: () => Date;

  constructor(
    private readonly store: ClaimStore,
    private readonly options: QuoteClaimOptions
  ) {
    this.now = options.now ?? (() => new Date());
  }

  async claim(token: string, profileId: string): Promise<ClaimResult> {
    if (!CLAIM_TOKEN_PATTERN.test(token) || !isUuid(profileId)) {
      return { status: "unknown", devisId: null };
    }
    return this.store.consume(hashToken(token, this.options.pepper), profileId, this.now());
  }
}

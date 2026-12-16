import { jwtVerify, type JWTVerifyGetKey } from "jose";

import { ApiError } from "@/backend/core/errors";
import { isUuid } from "@/backend/core/validation";

import type { MfaLevel } from "./authorization";

export interface VerifiedIdentity {
  userId: string;
  sessionId: string | null;
  mfaLevel: MfaLevel;
  expiresAt: Date;
}

export interface JwtVerifierOptions {
  keyResolver: JWTVerifyGetKey;
  issuer: string;
  audience: string;
  algorithms?: readonly string[];
  clockToleranceSeconds?: number;
}

const MAX_TOKEN_LENGTH = 4096;
const MIN_TOKEN_LENGTH = 20;

function unauthorized(): ApiError {
  return new ApiError("UNAUTHORIZED", "Session invalide ou expirée.", 401);
}

/**
 * Verifie un jeton Supabase Auth : signature JWKS, emetteur, auditoire,
 * expiration et format du sujet. Le role et les permissions ne sont jamais lus
 * dans le jeton : ils sont charges depuis la base apres cette verification.
 */
export function createJwtVerifier(options: JwtVerifierOptions) {
  const algorithms = [...(options.algorithms ?? ["RS256", "ES256"])];
  const clockTolerance = options.clockToleranceSeconds ?? 5;

  return async function verifyToken(token: string): Promise<VerifiedIdentity> {
    if (
      typeof token !== "string" ||
      token.length < MIN_TOKEN_LENGTH ||
      token.length > MAX_TOKEN_LENGTH
    ) {
      throw unauthorized();
    }

    let payload: Record<string, unknown>;
    try {
      const resultat = await jwtVerify(token, options.keyResolver, {
        issuer: options.issuer,
        audience: options.audience,
        algorithms,
        clockTolerance,
        requiredClaims: ["sub", "exp"],
      });
      payload = resultat.payload as Record<string, unknown>;
    } catch {
      throw unauthorized();
    }

    const subject = payload.sub;
    const expiration = payload.exp;
    if (
      typeof subject !== "string" ||
      !isUuid(subject) ||
      typeof expiration !== "number" ||
      !Number.isFinite(expiration)
    ) {
      throw unauthorized();
    }

    const sessionId =
      typeof payload.session_id === "string" && payload.session_id.length <= 128
        ? payload.session_id
        : null;

    return {
      userId: subject,
      sessionId,
      mfaLevel: payload.aal === "aal2" ? "aal2" : "aal1",
      expiresAt: new Date(expiration * 1000),
    };
  };
}

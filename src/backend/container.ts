import { createRemoteJWKSet, type JWTVerifyGetKey } from "jose";
import { join } from "node:path";

import { AuditJournal } from "@/backend/audit/journal";
import { PrismaAuditStore } from "@/backend/audit/prisma-store";
import { getEnv, type Env } from "@/backend/core/env";
import { parseOriginesSupplementaires } from "@/backend/core/origins";
import { createProjectService } from "@/backend/features/chantiers/service";
import { PrismaChantierRepository } from "@/backend/features/chantiers/prisma-repository";
import { createTaskService } from "@/backend/features/taches/service";
import { PrismaTacheRepository } from "@/backend/features/taches/prisma-repository";
import { createNotificationService } from "@/backend/features/notifications/service";
import { PrismaNotificationRepository } from "@/backend/features/notifications/prisma-repository";
import { createFichierService } from "@/backend/features/fichiers/service";
import { PrismaFichierRepository } from "@/backend/features/fichiers/prisma-repository";
import { StockagePiecesLocal } from "@/backend/features/fichiers/stockage-local";
import { createQuoteService } from "@/backend/features/devis/service";
import { PrismaClaimStore } from "@/backend/features/devis/prisma-claim-store";
import { PrismaQuoteRepository } from "@/backend/features/devis/prisma-repository";
import { QuoteClaimService } from "@/backend/security/tokens";
import { PrismaIdempotencyStore } from "@/backend/http/prisma-idempotency-store";
import type { RouteDependencies } from "@/backend/http/route";
import { LIMITES } from "@/shared/constants/limites";
import { MemoryRateStore, RateLimiter } from "@/backend/security/rate-limit";
import { PrismaProfileStore } from "@/backend/security/prisma-profile-store";
import { createJwtVerifier } from "@/backend/security/session";
import { UpstashRateStore } from "@/backend/security/upstash-rate-store";

const PEPPER_DEVELOPPEMENT = "developpement-structura-pepper-32";

/** En production, le nom de l erreur suffit : son message peut contenir des donnees. */
function descriptionErreur(error: unknown, env: Env): string {
  if (env.NODE_ENV !== "production" && error instanceof Error) {
    return error.message;
  }
  return error instanceof Error ? error.name : "Erreur inconnue.";
}

function creerVerificateur(env: Env) {
  const base = env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL est requis pour verifier les sessions.");
  }
  const origine = base.replace(/\/$/, "");
  const jwks = createRemoteJWKSet(new URL(origine + "/auth/v1/.well-known/jwks.json"));
  const secret = env.SUPABASE_JWT_SECRET ? new TextEncoder().encode(env.SUPABASE_JWT_SECRET) : null;

  const keyResolver: JWTVerifyGetKey = (protectedHeader, token) => {
    if (protectedHeader.alg === "HS256") {
      if (!secret) {
        return Promise.reject(new Error("Algorithme de signature non configure."));
      }
      return Promise.resolve(secret);
    }
    return jwks(protectedHeader, token);
  };

  return createJwtVerifier({
    keyResolver,
    issuer: origine + "/auth/v1",
    audience: "authenticated",
    algorithms: secret ? ["RS256", "ES256", "HS256"] : ["RS256", "ES256"],
  });
}

function creerMagasinDeDebit(env: Env) {
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    return new UpstashRateStore({
      url: env.UPSTASH_REDIS_REST_URL,
      token: env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
  if (env.NODE_ENV === "production") {
    throw new Error("Un magasin de limitation de debit partage est requis en production.");
  }
  return new MemoryRateStore();
}

export interface BackendServices {
  route: RouteDependencies;
  quotes: ReturnType<typeof createQuoteService>;
  claims: QuoteClaimService;
  projects: ReturnType<typeof createProjectService>;
  tasks: ReturnType<typeof createTaskService>;
  notifications: ReturnType<typeof createNotificationService>;
  fichiers: ReturnType<typeof createFichierService>;
}

let services: BackendServices | null = null;
let verificateurSession: ReturnType<typeof createJwtVerifier> | null = null;

/**
 * Vérificateur de session partagé : les routes API et les composants serveur
 * (espace client) valident les jetons avec la même clé et les mêmes règles.
 */
export function getVerificateurSession(): ReturnType<typeof createJwtVerifier> {
  if (!verificateurSession) {
    verificateurSession = creerVerificateur(getEnv());
  }
  return verificateurSession;
}

/**
 * Composition unique des dependances. Tout est construit paresseusement pour
 * que le build ne depende pas des secrets de runtime.
 */
export function getBackend(): BackendServices {
  if (services) {
    return services;
  }

  const env = getEnv();
  const pepper = env.JOURNAL_IP_PEPPER ?? PEPPER_DEVELOPPEMENT;
  const audit = new AuditJournal(new PrismaAuditStore(), {
    pepper,
    onError: (error) => {
      console.error("[audit] Echec d ecriture du journal.", descriptionErreur(error, env));
    },
  });

  const origins = new Set<string>();
  if (env.APP_ORIGIN) {
    origins.add(env.APP_ORIGIN.replace(/\/$/, ""));
  }
  if (env.NODE_ENV !== "production") {
    const port = env.PORT ?? "3000";
    origins.add("http://localhost:" + port);
    origins.add("http://127.0.0.1:" + port);
  }
  if (origins.size === 0) {
    throw new Error("APP_ORIGIN est requis pour proteger les mutations.");
  }

  const route: RouteDependencies = {
    verifyToken: creerVerificateur(env),
    profiles: new PrismaProfileStore(),
    limiter: new RateLimiter(creerMagasinDeDebit(env)),
    audit,
    allowedOrigins: [...origins],
    corsOrigins: [...origins, ...parseOriginesSupplementaires(env.TAURI_ORIGINS)],
    rateLimitPepper: pepper,
    idempotency: new PrismaIdempotencyStore(),
    reportError: (error, contexte) => {
      console.error(
        "[api] " + contexte.route + " " + contexte.requestId,
        descriptionErreur(error, env)
      );
    },
  };

  const fichiers = createFichierService({
    repository: new PrismaFichierRepository(),
    stockage: new StockagePiecesLocal(
      env.STOCKAGE_PIECES_CHEMIN ?? join(process.cwd(), ".stockage-pieces")
    ),
    audit,
  });

  services = {
    route,
    quotes: createQuoteService({
      repository: new PrismaQuoteRepository(),
      audit,
      pepper,
      pieces: fichiers,
      fraisDemande: LIMITES.devis.fraisDemande,
    }),
    claims: new QuoteClaimService(new PrismaClaimStore(), { pepper }),
    projects: createProjectService({
      repository: new PrismaChantierRepository(),
      audit,
    }),
    tasks: createTaskService({
      repository: new PrismaTacheRepository(),
      audit,
    }),
    notifications: createNotificationService({
      repository: new PrismaNotificationRepository(),
      audit,
    }),
    fichiers,
  };
  return services;
}

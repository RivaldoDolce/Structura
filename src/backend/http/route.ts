import { randomUUID } from "node:crypto";

import type { ZodType } from "zod";

import type { AuditJournal } from "@/backend/audit/journal";
import { ApiError, isApiError } from "@/backend/core/errors";
import { hashIp } from "@/backend/audit/journal";
import {
  createSecurityContext,
  requirePermission,
  type SecurityContext,
  type SecurityProfile,
} from "@/backend/security/authorization";
import type { BackendPermission } from "@/backend/security/permissions";
import {
  rateLimitHeaders,
  type RateLimitDecision,
  type RateLimitOptions,
  type RateLimiter,
} from "@/backend/security/rate-limit";
import type { VerifiedIdentity } from "@/backend/security/session";
import { extractAccessToken } from "@/backend/security/session-cookie";

import { readJsonBody } from "./body";
import { appliquerCors } from "./cors";
import { hashIdempotencyKey, isIdempotencyKey, type IdempotencyStore } from "./idempotency";
import { errorResponse, jsonResponse } from "./response";

export interface ProfileStore {
  load(id: string): Promise<Omit<SecurityProfile, "mfaLevel" | "sessionId"> | null>;
}

export interface RouteDependencies {
  verifyToken: (token: string) => Promise<VerifiedIdentity>;
  profiles: ProfileStore;
  limiter: RateLimiter;
  audit: AuditJournal;
  /** Origines autorisees pour les requetes portees par cookie (CSRF). */
  allowedOrigins: readonly string[];
  /** Origines autorisees pour le back-office Tauri (Bearer uniquement). */
  corsOrigins?: readonly string[];
  rateLimitPepper: string;
  idempotency?: IdempotencyStore;
  reportError?: (error: unknown, context: { requestId: string; route: string }) => void;
}

export interface RouteResult {
  status?: number;
  body?: unknown;
  headers?: Record<string, string>;
}

export interface RouteInput<TBody> {
  request: Request;
  body: TBody;
  context: SecurityContext | null;
  requestId: string;
  ip: string;
}

export interface RouteConfig<TBody> {
  name: string;
  methods: readonly string[];
  access: "public" | "authenticated";
  permission?: BackendPermission;
  rateLimit?: RateLimitOptions;
  bodySchema?: ZodType<TBody>;
  maxBodyBytes?: number;
  /** Protection contre le rejeu : active uniquement sur les mutations. */
  idempotency?: { ttlMs?: number; required?: boolean };
  handler: (input: RouteInput<TBody>) => Promise<RouteResult>;
}

const MUTATIONS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._:-]{1,64}$/;
const DUREE_IDEMPOTENCE_DEFAUT = 24 * 60 * 60 * 1000;
const DUREE_IDEMPOTENCE_MIN = 60 * 1000;
const DUREE_IDEMPOTENCE_MAX = 7 * 24 * 60 * 60 * 1000;

function unauthorized(): ApiError {
  return new ApiError("UNAUTHORIZED", "Session invalide ou expirée.", 401);
}

function requestIdOf(request: Request): string {
  const fourni = request.headers.get("x-request-id");
  if (fourni && REQUEST_ID_PATTERN.test(fourni)) {
    return fourni;
  }
  return randomUUID();
}

function clientIp(request: Request): string {
  const transmis = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const direct = request.headers.get("x-real-ip")?.trim();
  const ip = transmis || direct || "";
  return ip.length > 0 && ip.length <= 64 ? ip : "inconnu";
}

interface TokenSource {
  token: string;
  source: "bearer" | "cookie";
}

function extractToken(request: Request): TokenSource | null {
  const authorization = request.headers.get("authorization");
  if (authorization) {
    const correspondance = /^Bearer ([A-Za-z0-9._~+/=-]{1,4096})$/.exec(authorization.trim());
    return correspondance ? { token: correspondance[1], source: "bearer" } : null;
  }

  const cookieToken = extractAccessToken(request.headers.get("cookie"));
  return cookieToken ? { token: cookieToken, source: "cookie" } : null;
}

function enforceSameOrigin(request: Request, allowedOrigins: readonly string[]): void {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    throw new ApiError("CSRF_REFUSE", "Origine de la requête refusée.", 403);
  }
  const origin = request.headers.get("origin");
  if (!origin || !allowedOrigins.includes(origin)) {
    throw new ApiError("CSRF_REFUSE", "Origine de la requête refusée.", 403);
  }
}

async function authenticate(deps: RouteDependencies, token: string): Promise<SecurityContext> {
  let identite: VerifiedIdentity;
  try {
    identite = await deps.verifyToken(token);
  } catch {
    throw unauthorized();
  }
  const profil = await deps.profiles.load(identite.userId);
  if (!profil) {
    throw unauthorized();
  }
  return createSecurityContext({
    ...profil,
    mfaLevel: identite.mfaLevel,
    sessionId: identite.sessionId,
  });
}

function champInvalide(champ: string, message: string): ApiError {
  const erreur = new ApiError("VALIDATION", "Certaines informations sont invalides.", 400);
  erreur.fields = { [champ]: [message] };
  return erreur;
}

function validationError(error: {
  flatten: () => { fieldErrors: Record<string, string[] | undefined> };
}): ApiError {
  const brut = error.flatten().fieldErrors;
  const champs: Record<string, string[]> = {};
  for (const [cle, messages] of Object.entries(brut)) {
    if (messages && messages.length > 0) {
      champs[cle] = messages.slice(0, 3).map((message) => message.slice(0, 200));
    }
  }
  const erreur = new ApiError("VALIDATION", "Certaines informations sont invalides.", 400);
  if (Object.keys(champs).length > 0) {
    erreur.fields = champs;
  }
  return erreur;
}

/**
 * Fabrique unique des routes API : methode, limitation, CSRF, session,
 * permission, corps borne, validation, idempotence, erreurs et en-tetes sont
 * traites au meme endroit, dans cet ordre. Une route ne peut pas oublier une
 * etape.
 */
async function libererReservation(
  deps: RouteDependencies,
  reservation: { hash: string; expiresAt: Date },
  trace: { requestId: string; route: string }
): Promise<void> {
  if (!deps.idempotency) {
    return;
  }
  try {
    await deps.idempotency.release(reservation.hash, reservation.expiresAt);
  } catch (error) {
    deps.reportError?.(error, trace);
  }
}

export function createRoute<TBody = undefined>(
  config: RouteConfig<TBody>,
  deps: RouteDependencies
) {
  // Une permission sans session serait silencieusement ignoree : la fabrique
  // refuse une configuration incoherente avant de servir la moindre requete.
  if (config.permission && config.access !== "authenticated") {
    throw new Error("Une permission exige une route authentifiee.");
  }

  const methods = config.methods.map((method) => method.toUpperCase());

  const executer = async function executer(request: Request): Promise<Response> {
    const requestId = requestIdOf(request);
    const ip = clientIp(request);
    let rateDecision: RateLimitDecision | null = null;
    let context: SecurityContext | null = null;

    try {
      const method = request.method.toUpperCase();
      if (!methods.includes(method)) {
        return errorResponse(new ApiError("METHODE_NON_AUTORISEE", "Méthode non autorisée.", 405), {
          requestId,
          headers: { Allow: methods.join(", ") },
        });
      }

      if (config.rateLimit) {
        const cle = config.name + ":" + (hashIp(ip, deps.rateLimitPepper) ?? "inconnu");
        rateDecision = await deps.limiter.consume(cle, config.rateLimit);
        if (!rateDecision.allowed) {
          return errorResponse(
            new ApiError("TROP_DE_REQUETES", "Trop de requêtes. Réessayez plus tard.", 429),
            { requestId, headers: rateLimitHeaders(rateDecision) }
          );
        }
      }

      const token = extractToken(request);
      if (MUTATIONS.has(method) && token?.source === "cookie") {
        enforceSameOrigin(request, deps.allowedOrigins);
      }

      if (config.access === "authenticated") {
        if (!token) {
          throw unauthorized();
        }
        context = await authenticate(deps, token.token);
        if (config.permission) {
          requirePermission(context, config.permission);
        }
      }

      let body = undefined as TBody;
      if (config.bodySchema && method !== "GET" && method !== "HEAD") {
        const brut = await readJsonBody(request, config.maxBodyBytes);
        const analyse = config.bodySchema.safeParse(brut);
        if (!analyse.success) {
          throw validationError(analyse.error);
        }
        body = analyse.data;
      }

      let idempotencyKey: { hash: string; expiresAt: Date } | null = null;
      if (config.idempotency && MUTATIONS.has(method)) {
        const fournie = request.headers.get("idempotency-key");
        if (!fournie && config.idempotency.required) {
          throw champInvalide("Idempotency-Key", "Une clé d’idempotence est requise.");
        }
        if (fournie !== null) {
          if (!isIdempotencyKey(fournie)) {
            throw champInvalide("Idempotency-Key", "Clé d’idempotence invalide.");
          }
          if (!deps.idempotency) {
            throw new ApiError("INTERNE", "Service indisponible.", 500);
          }
          const portee =
            config.name +
            "|" +
            (context
              ? "profil:" + context.profile.id
              : "public:" + (hashIp(ip, deps.rateLimitPepper) ?? "inconnu"));
          const hash = hashIdempotencyKey(fournie, deps.rateLimitPepper, portee);
          const maintenant = new Date();
          const duree = Math.min(
            Math.max(config.idempotency.ttlMs ?? DUREE_IDEMPOTENCE_DEFAUT, DUREE_IDEMPOTENCE_MIN),
            DUREE_IDEMPOTENCE_MAX
          );
          const expiresAt = new Date(maintenant.getTime() + duree);
          const reservation = await deps.idempotency.reserve({
            keyHash: hash,
            scope: portee,
            now: maintenant,
            expiresAt,
          });
          if (reservation.state === "replay") {
            return jsonResponse(reservation.response.body ?? null, {
              status: reservation.response.status,
              requestId,
              headers: {
                ...(rateDecision ? rateLimitHeaders(rateDecision) : {}),
                "Idempotency-Replayed": "true",
              },
            });
          }
          if (reservation.state === "in_progress") {
            throw new ApiError("CONFLIT", "Une requête identique est déjà en cours.", 409);
          }
          idempotencyKey = { hash, expiresAt };
        }
      }

      let resultat: RouteResult;
      try {
        resultat = await config.handler({ request, body, context, requestId, ip });
      } catch (error) {
        if (idempotencyKey) {
          await libererReservation(deps, idempotencyKey, { requestId, route: config.name });
        }
        throw error;
      }

      const status = resultat.status ?? 200;
      if (idempotencyKey && deps.idempotency) {
        if (status >= 200 && status < 400) {
          try {
            await deps.idempotency.complete(
              idempotencyKey.hash,
              { status, body: resultat.body ?? null },
              idempotencyKey.expiresAt
            );
          } catch (completeError) {
            deps.reportError?.(completeError, { requestId, route: config.name });
            await libererReservation(deps, idempotencyKey, { requestId, route: config.name });
          }
        } else {
          await libererReservation(deps, idempotencyKey, { requestId, route: config.name });
        }
      }

      return jsonResponse(resultat.body ?? null, {
        status,
        requestId,
        headers: {
          ...(rateDecision ? rateLimitHeaders(rateDecision) : {}),
          ...(resultat.headers ?? {}),
        },
      });
    } catch (error) {
      const entetes = rateDecision ? rateLimitHeaders(rateDecision) : undefined;

      if (isApiError(error)) {
        if (error.status === 401 || error.status === 403) {
          await deps.audit.record({
            action: "acces.refuse",
            actorId: context?.profile.id ?? null,
            entity: "route",
            entityId: null,
            after: { route: config.name, code: error.code },
            ip,
            userAgent: request.headers.get("user-agent"),
            requestId,
          });
        }
        return errorResponse(error, { requestId, headers: entetes });
      }

      deps.reportError?.(error, { requestId, route: config.name });
      return errorResponse(new ApiError("INTERNE", "Une erreur inattendue est survenue.", 500), {
        requestId,
        headers: entetes,
      });
    }
  };

  return async function route(request: Request): Promise<Response> {
    const origine = request.headers.get("origin");
    const corsOrigin = origine && deps.corsOrigins?.includes(origine) ? origine : null;
    const response = await executer(request);
    if (corsOrigin) {
      appliquerCors(response, corsOrigin);
    }
    return response;
  };
}

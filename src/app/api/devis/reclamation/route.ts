import { getBackend } from "@/backend/container";
import { ApiError } from "@/backend/core/errors";
import { quoteClaimSchema, type QuoteClaimRequest } from "@/backend/features/devis/claim-schema";
import { runPreflight, runRoute } from "@/backend/http/next";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Preflight CORS : seules les origines Tauri configurees recoivent une reponse. */
export function OPTIONS(request: Request): Response {
  return runPreflight(request);
}

/**
 * Réclamation authentifiée d un devis anonyme. Le jeton est un secret porteur
 * à usage unique ; un jeton inconnu, expiré, déjà consommé ou rattaché à un
 * autre compte reçoit la même réponse 404, sans oracle sur son état.
 */
export async function POST(request: Request): Promise<Response> {
  return runRoute<QuoteClaimRequest>(
    {
      name: "devis.reclamation",
      methods: ["POST"],
      access: "authenticated",
      rateLimit: { max: 10, windowMs: 60_000 },
      idempotency: { ttlMs: 24 * 60 * 60 * 1000 },
      maxBodyBytes: 2 * 1024,
      bodySchema: quoteClaimSchema,
      handler: async ({ body, context, ip, requestId }) => {
        if (!context) {
          throw new ApiError("UNAUTHORIZED", "Session invalide ou expirée.", 401);
        }
        if (context.profile.role !== "CLIENT") {
          throw new ApiError("FORBIDDEN", "Accès refusé.", 403);
        }

        const backend = getBackend();
        const resultat = await backend.claims.claim(body.token, context.profile.id);
        if (resultat.status !== "linked" || !resultat.devisId) {
          throw new ApiError("INTROUVABLE", "Demande introuvable.", 404);
        }

        await backend.route.audit.record({
          action: "devis.reclame",
          actorId: context.profile.id,
          entity: "devis",
          entityId: resultat.devisId,
          after: { statut: "reclame" },
          ip,
          userAgent: request.headers.get("user-agent"),
          requestId,
        });

        return { status: 200, body: { reclamation: "liee" } };
      },
    },
    request
  );
}

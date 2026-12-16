import { getBackend } from "@/backend/container";
import { devisRequestSchema, type DevisRequest } from "@/backend/features/devis/schema";
import { runPreflight, runRoute } from "@/backend/http/next";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Preflight CORS : seules les origines Tauri configurees recoivent une reponse. */
export function OPTIONS(request: Request): Response {
  return runPreflight(request);
}

/**
 * Tunnel public de demande de devis : sans compte, strictement valide, limite
 * en debit et protege par un champ piege. La reference renvoyee est identique
 * dans le cas piege afin de ne pas informer le robot.
 */
export async function POST(request: Request): Promise<Response> {
  return runRoute<DevisRequest>(
    {
      name: "public.devis",
      methods: ["POST"],
      access: "public",
      rateLimit: { max: 5, windowMs: 60_000 },
      idempotency: { ttlMs: 24 * 60 * 60 * 1000 },
      maxBodyBytes: 32 * 1024,
      bodySchema: devisRequestSchema,
      handler: async ({ body, ip, requestId }) => {
        const resultat = await getBackend().quotes.submit({
          request: body,
          ip,
          userAgent: request.headers.get("user-agent"),
          requestId,
        });
        return { status: 201, body: { reference: resultat.reference } };
      },
    },
    request
  );
}

import { getBackend } from "@/backend/container";
import { attributionSchema, type AttributionInput } from "@/backend/features/chantiers/schema";
import { requireContext } from "@/backend/http/context";
import { runPreflight, runRoute } from "@/backend/http/next";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Preflight CORS : seules les origines Tauri configurees recoivent une reponse. */
export function OPTIONS(request: Request): Response {
  return runPreflight(request);
}

/** Attribution reservee au proprietaire ; le perimetre est verifie cote serveur. */
export async function POST(
  request: Request,
  contexte: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await contexte.params;
  return runRoute<AttributionInput>(
    {
      name: "chantiers.attribution",
      methods: ["POST"],
      access: "authenticated",
      permission: "projects.assign",
      rateLimit: { max: 20, windowMs: 60_000 },
      maxBodyBytes: 4 * 1024,
      bodySchema: attributionSchema,
      handler: async ({ body, context, ip, requestId }) => {
        await getBackend().projects.assign(requireContext(context), {
          projectId: id,
          chefProjetId: body.chefProjetId,
          ip,
          userAgent: request.headers.get("user-agent"),
          requestId,
        });
        return { status: 201, body: { attribue: true } };
      },
    },
    request
  );
}

import { getBackend } from "@/backend/container";
import { avancementSchema, type AvancementInput } from "@/backend/features/chantiers/schema";
import { requireContext } from "@/backend/http/context";
import { runPreflight, runRoute } from "@/backend/http/next";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Preflight CORS : seules les origines Tauri configurees recoivent une reponse. */
export function OPTIONS(request: Request): Response {
  return runPreflight(request);
}

export async function PATCH(
  request: Request,
  contexte: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await contexte.params;
  return runRoute<AvancementInput>(
    {
      name: "chantiers.avancement",
      methods: ["PATCH"],
      access: "authenticated",
      permission: "projects.progress.update",
      rateLimit: { max: 30, windowMs: 60_000 },
      maxBodyBytes: 4 * 1024,
      bodySchema: avancementSchema,
      handler: async ({ body, context, ip, requestId }) => ({
        body: await getBackend().projects.updateProgress(requireContext(context), {
          id,
          pourcentageAvancement: body.pourcentageAvancement,
          phaseActuelle: body.phaseActuelle,
          ip,
          userAgent: request.headers.get("user-agent"),
          requestId,
        }),
      }),
    },
    request
  );
}

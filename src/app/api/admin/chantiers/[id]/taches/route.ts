import { getBackend } from "@/backend/container";
import { requireContext } from "@/backend/http/context";
import { runPreflight, runRoute } from "@/backend/http/next";
import { saisieTacheSchema, type SaisieTache } from "@/backend/features/taches/schema";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Preflight CORS : seules les origines Tauri configurees recoivent une reponse. */
export function OPTIONS(request: Request): Response {
  return runPreflight(request);
}

/** Liste des tâches d'un chantier : le périmètre est vérifié côté service. */
export async function GET(
  request: Request,
  contexte: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await contexte.params;
  return runRoute<undefined>(
    {
      name: "chantiers.taches.liste",
      methods: ["GET"],
      access: "authenticated",
      rateLimit: { max: 120, windowMs: 60_000 },
      handler: async ({ context }) => ({
        body: { taches: await getBackend().tasks.list(requireContext(context), id) },
      }),
    },
    request
  );
}

/** Création par le chef de projet sur son chantier attribué. */
export async function POST(
  request: Request,
  contexte: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await contexte.params;
  return runRoute<SaisieTache>(
    {
      name: "chantiers.taches.creation",
      methods: ["POST"],
      access: "authenticated",
      permission: "projects.tasks.manage",
      rateLimit: { max: 30, windowMs: 60_000 },
      maxBodyBytes: 8 * 1024,
      bodySchema: saisieTacheSchema,
      handler: async ({ body, context, ip, requestId }) => {
        const tache = await getBackend().tasks.create(requireContext(context), id, body, {
          ip,
          userAgent: request.headers.get("user-agent"),
          requestId,
        });
        return { status: 201, body: { tache } };
      },
    },
    request
  );
}

import { getBackend } from "@/backend/container";
import { requireContext } from "@/backend/http/context";
import { runPreflight, runRoute } from "@/backend/http/next";
import { modificationTacheSchema, type ModificationTache } from "@/backend/features/taches/schema";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Preflight CORS : seules les origines Tauri configurees recoivent une reponse. */
export function OPTIONS(request: Request): Response {
  return runPreflight(request);
}

/** Modification partielle : le service vérifie le périmètre et l'appartenance. */
export async function PATCH(
  request: Request,
  contexte: { params: Promise<{ id: string; tacheId: string }> }
): Promise<Response> {
  const { id, tacheId } = await contexte.params;
  return runRoute<ModificationTache>(
    {
      name: "chantiers.taches.modification",
      methods: ["PATCH"],
      access: "authenticated",
      permission: "projects.tasks.manage",
      rateLimit: { max: 60, windowMs: 60_000 },
      maxBodyBytes: 8 * 1024,
      bodySchema: modificationTacheSchema,
      handler: async ({ body, context, ip, requestId }) => {
        const tache = await getBackend().tasks.update(requireContext(context), id, tacheId, body, {
          ip,
          userAgent: request.headers.get("user-agent"),
          requestId,
        });
        return { body: { tache } };
      },
    },
    request
  );
}

/** Suppression : la tâche doit appartenir au chantier adressé. */
export async function DELETE(
  request: Request,
  contexte: { params: Promise<{ id: string; tacheId: string }> }
): Promise<Response> {
  const { id, tacheId } = await contexte.params;
  return runRoute<undefined>(
    {
      name: "chantiers.taches.suppression",
      methods: ["DELETE"],
      access: "authenticated",
      permission: "projects.tasks.manage",
      rateLimit: { max: 30, windowMs: 60_000 },
      handler: async ({ context, ip, requestId }) => {
        await getBackend().tasks.delete(requireContext(context), id, tacheId, {
          ip,
          userAgent: request.headers.get("user-agent"),
          requestId,
        });
        return { status: 204 };
      },
    },
    request
  );
}

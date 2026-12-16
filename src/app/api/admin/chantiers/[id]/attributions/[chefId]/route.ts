import { getBackend } from "@/backend/container";
import { requireContext } from "@/backend/http/context";
import { runPreflight, runRoute } from "@/backend/http/next";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Preflight CORS : seules les origines Tauri configurees recoivent une reponse. */
export function OPTIONS(request: Request): Response {
  return runPreflight(request);
}

/** Retire une attribution ; la reponse reste idempotente si elle etait deja inactive. */
export async function DELETE(
  request: Request,
  contexte: { params: Promise<{ id: string; chefId: string }> }
): Promise<Response> {
  const { id, chefId } = await contexte.params;
  return runRoute<undefined>(
    {
      name: "chantiers.attribution.revocation",
      methods: ["DELETE"],
      access: "authenticated",
      permission: "projects.assign",
      rateLimit: { max: 20, windowMs: 60_000 },
      handler: async ({ context, ip, requestId }) => ({
        body: await getBackend().projects.revoke(requireContext(context), {
          projectId: id,
          chefProjetId: chefId,
          ip,
          userAgent: request.headers.get("user-agent"),
          requestId,
        }),
      }),
    },
    request
  );
}

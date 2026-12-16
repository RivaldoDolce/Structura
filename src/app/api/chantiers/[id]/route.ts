import { getBackend } from "@/backend/container";
import { requireContext } from "@/backend/http/context";
import { runPreflight, runRoute } from "@/backend/http/next";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Preflight CORS : seules les origines Tauri configurees recoivent une reponse. */
export function OPTIONS(request: Request): Response {
  return runPreflight(request);
}

export async function GET(
  request: Request,
  contexte: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await contexte.params;
  return runRoute<undefined>(
    {
      name: "chantiers.detail",
      methods: ["GET"],
      access: "authenticated",
      rateLimit: { max: 120, windowMs: 60_000 },
      handler: async ({ context }) => ({
        body: await getBackend().projects.get(requireContext(context), id),
      }),
    },
    request
  );
}

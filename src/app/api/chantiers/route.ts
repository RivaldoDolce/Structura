import { getBackend } from "@/backend/container";
import { requireContext } from "@/backend/http/context";
import { runPreflight, runRoute } from "@/backend/http/next";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Preflight CORS : seules les origines Tauri configurees recoivent une reponse. */
export function OPTIONS(request: Request): Response {
  return runPreflight(request);
}

function entier(valeur: string | null, defaut: number): number {
  if (!valeur) {
    return defaut;
  }
  const nombre = Number(valeur);
  return Number.isSafeInteger(nombre) ? nombre : defaut;
}

/** Liste bornee : le client ne voit que ses chantiers, le chef que ses attributions. */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const page = entier(url.searchParams.get("page"), 1);
  const pageSize = entier(url.searchParams.get("pageSize"), 20);

  return runRoute<undefined>(
    {
      name: "chantiers.liste",
      methods: ["GET"],
      access: "authenticated",
      rateLimit: { max: 120, windowMs: 60_000 },
      handler: async ({ context }) => ({
        body: await getBackend().projects.list(requireContext(context), { page, pageSize }),
      }),
    },
    request
  );
}

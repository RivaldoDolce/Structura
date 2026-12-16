import { runPreflight, runRoute } from "@/backend/http/next";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Preflight CORS : seules les origines Tauri configurees recoivent une reponse. */
export function OPTIONS(request: Request): Response {
  return runPreflight(request);
}

/** Sonde de vivacite : ne touche ni la base ni les services externes. */
export async function GET(request: Request): Promise<Response> {
  return runRoute<undefined>(
    {
      name: "sante",
      methods: ["GET"],
      access: "public",
      rateLimit: { max: 60, windowMs: 60_000 },
      handler: async () => ({ body: { statut: "ok" } }),
    },
    request
  );
}

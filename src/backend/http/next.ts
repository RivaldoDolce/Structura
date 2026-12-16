import { getBackend } from "@/backend/container";

import { preflightResponse } from "./cors";
import { createRoute, type RouteConfig } from "./route";

/** Point d entree des handlers Next : construit les dependances au premier appel. */
export function runRoute<TBody>(config: RouteConfig<TBody>, request: Request): Promise<Response> {
  return createRoute(config, getBackend().route)(request);
}

/** Repond aux preflights CORS sans ouvrir la route metier. */
export function runPreflight(request: Request): Response {
  return preflightResponse(request, getBackend().route.corsOrigins ?? []);
}

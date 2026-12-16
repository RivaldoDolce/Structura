import { SECURITY_HEADERS } from "./response";

const ENTETES_AUTORISES = "Authorization, Content-Type, Idempotency-Key, X-Request-Id";
const ENTETES_EXPOSES =
  "X-Request-Id, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset, Retry-After, Idempotency-Replayed";

/**
 * CORS strict : seules les origines explicitement configurees sont acceptees.
 * Les cookies ne sont jamais autorises en cross-origin ; le back-office Tauri
 * s authentifie par Bearer et reste donc hors du peril CSRF.
 */
export function appliquerCors(response: Response, origine: string): void {
  response.headers.set("Access-Control-Allow-Origin", origine);
  response.headers.set("Access-Control-Expose-Headers", ENTETES_EXPOSES);
  response.headers.append("Vary", "Origin");
}

export function preflightResponse(request: Request, origines: readonly string[]): Response {
  const origine = request.headers.get("origin");
  if (!origine || !origines.includes(origine)) {
    return new Response(null, {
      status: 403,
      headers: { ...SECURITY_HEADERS, "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const entetes = new Headers(SECURITY_HEADERS);
  entetes.set("Access-Control-Allow-Origin", origine);
  entetes.set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  entetes.set("Access-Control-Allow-Headers", ENTETES_AUTORISES);
  entetes.set("Access-Control-Max-Age", "600");
  entetes.append("Vary", "Origin");
  return new Response(null, { status: 204, headers: entetes });
}

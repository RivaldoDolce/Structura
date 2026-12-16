import type { ApiError } from "@/backend/core/errors";

export const SECURITY_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
};

export interface ResponseOptions {
  status?: number;
  requestId: string;
  headers?: Record<string, string>;
}

function entetes(options: ResponseOptions): Headers {
  const resultat = new Headers(options.headers ?? {});
  // Les en-tetes de securite ne sont jamais delegues au gestionnaire.
  for (const [cle, valeur] of Object.entries(SECURITY_HEADERS)) {
    resultat.set(cle, valeur);
  }
  resultat.set("X-Request-Id", options.requestId);
  return resultat;
}

export function jsonResponse(data: unknown, options: ResponseOptions): Response {
  const statut = options.status ?? 200;
  if (statut === 204) {
    return new Response(null, { status: 204, headers: entetes(options) });
  }
  return new Response(JSON.stringify({ ok: true, data }), {
    status: statut,
    headers: (() => {
      const valeur = entetes(options);
      valeur.set("Content-Type", "application/json; charset=utf-8");
      return valeur;
    })(),
  });
}

export function errorResponse(error: ApiError, options: ResponseOptions): Response {
  const valeur = entetes(options);
  valeur.set("Content-Type", "application/json; charset=utf-8");
  return new Response(
    JSON.stringify({
      ok: false,
      error: {
        code: error.code,
        message: error.message,
        requestId: options.requestId,
        ...(error.fields ? { fields: error.fields } : {}),
      },
    }),
    { status: error.status, headers: valeur }
  );
}

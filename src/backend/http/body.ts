import { ApiError } from "@/backend/core/errors";

const DEFAULT_MAX_BYTES = 64 * 1024;

function refus(
  message: string,
  code: "VALIDATION" | "CHARGE_TROP_VOLUMINEUSE" | "TYPE_NON_SUPPORTE",
  status: number
): ApiError {
  return new ApiError(code, message, status);
}

/**
 * Lit un corps binaire borne en flux : la taille est verifiee a chaque morceau,
 * avant tout stockage complet. Un corps chunked ne peut donc pas saturer la
 * memoire en annoncant une taille mensongere.
 */
export async function readBoundedBody(request: Request, maxBytes: number): Promise<Uint8Array> {
  const annonce = request.headers.get("content-length");
  if (annonce) {
    const taille = Number(annonce);
    if (!Number.isFinite(taille) || taille < 0) {
      throw refus("Taille de requête invalide.", "VALIDATION", 400);
    }
    if (taille > maxBytes) {
      throw refus("La requête est trop volumineuse.", "CHARGE_TROP_VOLUMINEUSE", 413);
    }
  }

  const lecteur = request.body?.getReader();
  if (!lecteur) {
    throw refus("Un corps est requis.", "VALIDATION", 400);
  }

  const morceaux: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await lecteur.read();
      if (done) {
        break;
      }
      total += value.byteLength;
      if (total > maxBytes) {
        await lecteur.cancel().catch(() => undefined);
        throw refus("La requête est trop volumineuse.", "CHARGE_TROP_VOLUMINEUSE", 413);
      }
      morceaux.push(value);
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw refus("Le corps de la requête est illisible.", "VALIDATION", 400);
  }

  if (total === 0) {
    throw refus("Un corps est requis.", "VALIDATION", 400);
  }

  const octets = new Uint8Array(total);
  let position = 0;
  for (const morceau of morceaux) {
    octets.set(morceau, position);
    position += morceau.byteLength;
  }
  return octets;
}

/**
 * Lit un corps JSON borne en flux : la taille est verifiee a chaque morceau,
 * avant tout stockage complet. Un corps chunked ne peut donc pas saturer la
 * memoire en annoncant une taille mensongere.
 */
export async function readJsonBody(
  request: Request,
  maxBytes: number = DEFAULT_MAX_BYTES
): Promise<unknown> {
  const contentType = request.headers.get("content-type");
  const type = contentType?.split(";")[0]?.trim().toLowerCase();
  if (type !== "application/json") {
    throw refus("Le corps doit être au format JSON.", "TYPE_NON_SUPPORTE", 415);
  }

  const octets = await readBoundedBody(request, maxBytes);

  let texte: string;
  try {
    texte = new TextDecoder("utf-8", { fatal: true }).decode(octets);
  } catch {
    throw refus("Le corps JSON est invalide.", "VALIDATION", 400);
  }
  if (texte.trim().length === 0) {
    throw refus("Un corps JSON est requis.", "VALIDATION", 400);
  }

  try {
    return JSON.parse(texte) as unknown;
  } catch {
    throw refus("Le corps JSON est invalide.", "VALIDATION", 400);
  }
}

import { cookies } from "next/headers";

import { getVerificateurSession } from "@/backend/container";
import { extractAccessToken } from "@/backend/security/session-cookie";

/**
 * Identité du client pour les composants serveur de l'espace personnel.
 *
 * Le cookie est reconstruit en en-tête `Cookie` puis passé à l'extraction
 * éprouvée (cookie interne ou fragments Supabase SSR), et le jeton est TOUJOURS
 * vérifié cryptographiquement : la présence d'un cookie ne suffit jamais.
 * Retourne null pour un visiteur non connecté — la page décide alors de la
 * redirection.
 */
export async function identiteClient(): Promise<string | null> {
  const magasin = await cookies();
  if (magasin.size === 0) {
    return null;
  }
  const entete = magasin
    .getAll()
    .map((cookie) => cookie.name + "=" + cookie.value)
    .join(";");
  const jeton = extractAccessToken(entete);
  if (!jeton) {
    return null;
  }
  try {
    const identite = await getVerificateurSession()(jeton);
    return identite.userId;
  } catch {
    return null;
  }
}

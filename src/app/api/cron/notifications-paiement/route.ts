import { timingSafeEqual } from "node:crypto";

import { getBackend } from "@/backend/container";
import { ApiError } from "@/backend/core/errors";
import { errorResponse, jsonResponse } from "@/backend/http/response";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const HORIZON_JOURS = 14;

/**
 * Comparaison à temps constant : un secret comparé par égalité simple laisse
 * une fuite de chronométrage à qui sonde le point de terminaison.
 */
function secretValide(fourni: string | null, attendu: string): boolean {
  if (!fourni) {
    return false;
  }
  const octetsFournis = Buffer.from(fourni);
  const octetsAttendus = Buffer.from(attendu);
  if (octetsFournis.length !== octetsAttendus.length) {
    return false;
  }
  return timingSafeEqual(octetsFournis, octetsAttendus);
}

/**
 * Cron quotidien : notifie les clients des tâches payantes à venir (J-14).
 *
 * Protégé par un secret partagé — il n'y a ni session ni cookie à ce point
 * d'entrée. L'absence de configuration fait échouer la route en production
 * plutôt que de laisser un scanner déclencher les notifications.
 */
export async function POST(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) {
    return errorResponse(
      new ApiError("SERVICE_INDISPONIBLE", "Route de cron non configurée.", 503),
      { requestId: "cron-notifications" }
    );
  }

  const autorisation = request.headers.get("authorization");
  const jeton = autorisation?.startsWith("Bearer ") ? autorisation.slice(7) : null;
  if (!secretValide(jeton, secret)) {
    return errorResponse(new ApiError("UNAUTHORIZED", "Accès refusé.", 401), {
      requestId: "cron-notifications",
    });
  }

  const resultat = await getBackend().notifications.notifierEcheances({
    horizonJours: HORIZON_JOURS,
  });
  return jsonResponse(resultat, { requestId: "cron-notifications" });
}

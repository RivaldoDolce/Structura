import type { CodeErreurRepository } from "@/repositories/erreur-repository";

/**
 * Phrases destinées à l'opérateur, par code de transport.
 *
 * La formulation est décidée ici — et non laissée au message brut du
 * service — parce qu'un opérateur a besoin d'une suite d'action, pas d'un
 * détail de diagnostic : « votre session a expiré » appelle une
 * reconnexion, « permission insuffisante » n'invite pas à réessayer.
 * Le message du transport reste consultable dans la console pour le débogage.
 */
const MESSAGES: Record<CodeErreurRepository, string> = {
  VALIDATION_ERROR: "Certaines données sont invalides. Vérifiez les champs signalés.",
  UNAUTHORIZED: "Votre session a expiré. Reconnectez-vous pour continuer.",
  FORBIDDEN: "Votre profil ne permet pas d'accéder à cette ressource.",
  NOT_FOUND: "Cette ressource n'existe pas ou n'est plus disponible.",
  CONFLICT: "Cette ressource a été modifiée entre-temps. Rechargez la page.",
  RATE_LIMITED: "Trop de requêtes en peu de temps. Réessayez dans un instant.",
  INTERNAL: "Le service administrateur rencontre un problème. Réessayez dans un instant.",
};

/** Adresse l'erreur à l'opérateur, dans le langage de l'écran. */
export function messagePourOperateur(code: CodeErreurRepository): string {
  return MESSAGES[code];
}

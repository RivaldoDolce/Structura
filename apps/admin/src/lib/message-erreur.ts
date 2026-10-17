import type { CodeErreurRepository, ErreurRepository } from "@/repositories/erreur-repository";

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

/**
 * Codes dont le message vient du métier, et non du transport.
 *
 * Un conflit, une validation refusée ou une ressource absente sont des refus
 * délibérés du service : c'est lui qui sait pourquoi (« cette section est
 * archivée »), et sa phrase est la seule qui permette à l'opérateur de
 * débloquer la situation. Une panne, à l'inverse, n'a rien à dire d'utile —
 * le catalogue parle à sa place.
 */
const CODES_REFUS_METIER = ["VALIDATION_ERROR", "NOT_FOUND", "CONFLICT"] as const;

/** Phrase à afficher après l'échec d'une action demandée par l'opérateur. */
export function messageRefusAction(erreur: ErreurRepository): string {
  const message = erreur.message.trim();
  if ((CODES_REFUS_METIER as readonly string[]).includes(erreur.code) && message.length > 0) {
    return message;
  }
  return messagePourOperateur(erreur.code);
}

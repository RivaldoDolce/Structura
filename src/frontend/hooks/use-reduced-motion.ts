import { useCallback, useSyncExternalStore } from "react";

// Préférences lues côté client uniquement : le rendu serveur reste déterministe.
function litRequete(requete: string): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia(requete).matches;
}

function abonneRequete(requete: string, rappel: () => void): () => void {
  const media = window.matchMedia(requete);
  media.addEventListener("change", rappel);
  return () => media.removeEventListener("change", rappel);
}

function useRequeteMedia(requete: string): boolean {
  const abonnement = useCallback((rappel: () => void) => abonneRequete(requete, rappel), [requete]);
  const instantane = useCallback(() => litRequete(requete), [requete]);
  return useSyncExternalStore(abonnement, instantane, () => false);
}

export function useReducedMotion(): boolean {
  return useRequeteMedia("(prefers-reduced-motion: reduce)");
}

/**
 * Pointeur fin (souris, pavé tactile) : seul capable d un survol magnétique
 * précis. Tactile et clavier restent inertes — le magnétisme est un bonus,
 * jamais une condition de la conversion.
 */
export function usePointeurFin(): boolean {
  return useRequeteMedia("(pointer: fine)");
}

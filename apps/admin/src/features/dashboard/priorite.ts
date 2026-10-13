import type { ActionATraiter, PrioriteAction } from "@/schemas/admin";

/**
 * Ordre de la file d'attente.
 *
 * La priorité d'abord, parce que c'est elle qui décide de l'ordre de
 * traitement ; l'identifiant en départage, parce que deux actions de même
 * priorité doivent toujours se présenter dans le même ordre — une liste qui
 * se réordonne à chaque rechargement oblige l'opérateur à relire.
 */
const RANG_PIORITE: Record<PrioriteAction, number> = {
  HAUTE: 0,
  MOYENNE: 1,
  BASSE: 2,
};

/** Étiquette lisible d'une priorité : elle est écrite, pas déduite d'une couleur. */
export const LIBELLES_PRIORITE: Record<PrioriteAction, string> = {
  HAUTE: "Priorité haute",
  MOYENNE: "Priorité normale",
  BASSE: "Priorité basse",
};

/** File d'attente triée, sans modifier le tableau reçu. */
export function trierParPriorite(actions: ActionATraiter[]): ActionATraiter[] {
  return [...actions].sort((gauche, droite) => {
    const rang = RANG_PIORITE[gauche.priorite] - RANG_PIORITE[droite.priorite];
    return rang !== 0 ? rang : gauche.id.localeCompare(droite.id);
  });
}

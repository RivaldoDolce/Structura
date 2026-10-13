import { clsx } from "clsx";
import type { ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Concatène des classes Tailwind en résolvant les conflits : le dernier
 * appelant qui redéfinit `bg-*` gagne, ce qui rend les composants
 * surchargeables sans dupliquer toute leur recette de style.
 */
export function cn(...valeurs: ClassValue[]): string {
  return twMerge(clsx(valeurs));
}

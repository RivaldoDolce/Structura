import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Badge de statut (« Publié », « Priorité haute »).
 *
 * La couleur ne fait que confirmer un mot : le statut est écrit dans
 * l'élément, jamais porté par la seule teinte. C'est ce qui rend l'écran
 * lisible en export noir et blanc, pour un daltonien, et pour un lecteur
 * d'écran.
 */
const tons = {
  neutre: "bg-surface-2 text-encre-2 border-ligne",
  succes: "bg-surface-2 text-succes border-transparent",
  attention: "bg-surface-2 text-attention border-transparent",
  danger: "bg-surface-2 text-danger border-transparent",
  info: "bg-surface-2 text-accent border-transparent",
} as const;

export type TonBadge = keyof typeof tons;

export interface BadgeProps {
  ton?: TonBadge;
  className?: string;
  children: ReactNode;
}

export function Badge({ ton = "neutre", className, children }: BadgeProps) {
  return (
    <span
      data-ton={ton}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5",
        "text-xs font-medium whitespace-nowrap",
        tons[ton],
        className
      )}
    >
      {children}
    </span>
  );
}

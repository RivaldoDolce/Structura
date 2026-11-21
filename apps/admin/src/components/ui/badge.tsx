import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Badge de statut (« Publié », « Priorité haute ») — v3, pastille.
 *
 * La couleur ne fait que confirmer un mot : le statut est écrit dans
 * l'élément, jamais porté par la seule teinte. C'est ce qui rend l'écran
 * lisible en export noir et blanc, pour un daltonien, et pour un lecteur
 * d'écran. Le point reprend la couleur du texte (`currentColor`) : une
 * seule source de teinte par pastille — la même pour le fond, la bordure
 * et le signal.
 */
const tons = {
  neutre: "bg-surface-2 text-encre-2 border-ligne",
  succes: "bg-succes/10 text-succes border-succes/25",
  attention: "bg-attention/10 text-attention border-attention/25",
  danger: "bg-danger/10 text-danger border-danger/25",
  info: "bg-accent/10 text-accent border-accent/25",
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
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5",
        "text-xs font-medium whitespace-nowrap",
        tons[ton],
        className
      )}
    >
      <span aria-hidden="true" className="bg-current size-1.5 shrink-0 rounded-full" />
      {children}
    </span>
  );
}

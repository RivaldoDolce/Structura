import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Badge de statut (« Publié », « Priorité haute ») — v4, étiquette de carton.
 *
 * La couleur ne fait que confirmer un mot : le statut est écrit dans
 * l'élément, jamais porté par la seule teinte. C'est ce qui rend l'écran
 * lisible en export noir et blanc, pour un daltonien, et pour un lecteur
 * d'écran.
 *
 * Forme : un rectangle de 3 px, pas une pilule. Une pilule dans un tableau de
 * gestion se lit comme un bouton ; une étiquette carrée se lit comme une
 * cote, et c'est ce qu'elle est.
 */
const tons = {
  neutre: "border-ligne bg-surface-2 text-encre-2",
  succes: "border-succes/35 bg-succes/10 text-succes",
  attention: "border-attention/35 bg-attention/10 text-attention",
  danger: "border-danger/35 bg-danger/10 text-danger",
  info: "border-accent/35 bg-accent/10 text-accent",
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
        "inline-flex items-center gap-1.5 rounded-xs border px-1.5 py-px",
        "text-xs font-medium whitespace-nowrap",
        tons[ton],
        className
      )}
    >
      <span aria-hidden="true" className="bg-current size-1.5 shrink-0 rounded-[1px]" />
      {children}
    </span>
  );
}

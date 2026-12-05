import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/frontend/lib/cn";

/**
 * Étiquette d'état, écrite comme une annotation de planche : mono, capitales,
 * 2 px d'arrondi, filet d'un pixel.
 *
 * `accent` est la seule variante pleine (matière latérite, encre blanche) : un
 * cartouche qui crie est un cartouche qu'on ne lit plus. Les teintes sémantiques
 * restent des signaux, jamais des fonds décoratifs.
 */
const badgeVariantes = cva(
  "inline-flex items-center gap-1.5 rounded-vif border px-3 py-1 font-mono text-mono-xs uppercase",
  {
    variants: {
      variant: {
        signal: "border-signal/40 bg-signal/12 text-signal",
        accent: "border-transparent bg-accent text-accent-encre",
        ok: "border-ok/40 bg-ok/12 text-ok",
        danger: "border-danger/40 bg-danger/12 text-danger",
        outline: "border-line-strong text-ink-soft",
      },
    },
    defaultVariants: { variant: "signal" },
  }
);

export interface BadgeProps
  extends React.ComponentProps<"span">, VariantProps<typeof badgeVariantes> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariantes({ variant }), className)} {...props} />;
}

export { Badge, badgeVariantes };

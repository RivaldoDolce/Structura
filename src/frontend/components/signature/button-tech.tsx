"use client";

// Motion porte le survol ; Slot en mode asChild pour ne pas fuiter des props
// Motion vers le DOM de l'enfant (Link, etc.).
import { Slot } from "@radix-ui/react-slot";
import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/frontend/lib/cn";
import type { VarianteBouton } from "@/frontend/lib/lumieres";

export interface ButtonTechProps {
  /** Variante native : `encre` est la seule sombre utilisable sur une bande claire. */
  variant?: VarianteBouton;
  size?: "sm" | "default" | "lg";
  asChild?: boolean;
  isLoading?: boolean;
  icon?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  onClick?: (evenement: React.MouseEvent<HTMLButtonElement>) => void;
}

/*
 * Trois boutons, pas un de plus : la charte n'admet qu'un seul accent, donc une
 * seule matière de CTA (latérite pleine, encre blanche). `conversion` est ce CTA,
 * `ghost` l'action secondaire cerne d'un filet, `encre` le bouton sombre posé sur
 * une bande claire — le seul qui soit lisible sur papier et béton.
 */
const CLASSES_VARIANTES = {
  conversion: "bg-accent text-accent-encre font-semibold hover:bg-accent-survol",
  ghost: "border-line-strong text-ink hover:border-signal hover:bg-elevated",
  encre: "bg-encre text-paper hover:bg-encre-soft font-semibold",
} as const;

const CLASSES_TAILLES = {
  sm: "h-10 px-6 text-xs",
  default: "h-12 px-8 text-sm",
  lg: "h-14 px-10 text-base",
} as const;

// Bouton de marque aux coins en L qui s'écartent au survol : le geste reprend
// les équerres d'angle d'une planche cotée, il ne fait pas briller le bouton.
export const ButtonTech = React.forwardRef<HTMLButtonElement, ButtonTechProps>(
  (
    {
      variant = "conversion",
      size = "default",
      asChild = false,
      isLoading = false,
      icon,
      className,
      children,
      disabled,
      type = "button",
      onClick,
    },
    ref
  ) => {
    const classes = cn(
      "group relative inline-flex items-center justify-center gap-3 whitespace-nowrap rounded-control font-medium",
      // Propriétés nommées : le survol ne joue que sur la teinte de fond, la
      // bordure et l'opacité (état désactivé). `all` déclencherait des
      // transitions parasites sur la hauteur, la largeur et l'ombre.
      "transition-[background-color,border-color,color,opacity] duration-micro ease-out-expo",
      // L'anneau de focus est le seul halo du site : 2 px de signal, décalés de 2 px.
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-fond",
      "disabled:pointer-events-none disabled:opacity-50",
      CLASSES_VARIANTES[variant],
      CLASSES_TAILLES[size],
      className
    );

    if (asChild) {
      return (
        <Slot ref={ref} className={classes} aria-busy={isLoading || undefined}>
          {children}
        </Slot>
      );
    }

    return (
      <motion.button
        ref={ref}
        type={type}
        className={classes}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        onClick={onClick}
        whileHover={{ scale: disabled || isLoading ? 1 : 1.02 }}
        whileTap={{ scale: disabled || isLoading ? 1 : 0.98 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
      >
        <span
          aria-hidden="true"
          className="rounded-control pointer-events-none absolute inset-0 overflow-hidden"
        >
          <span className="absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2 border-current opacity-0 transition-[opacity,transform] duration-standard group-hover:-translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100" />
          <span className="absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2 border-current opacity-0 transition-[opacity,transform] duration-standard group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100" />
          <span className="absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-current opacity-0 transition-[opacity,transform] duration-standard group-hover:-translate-x-1 group-hover:translate-y-1 group-hover:opacity-100" />
          <span className="absolute right-0 bottom-0 h-3 w-3 border-r-2 border-b-2 border-current opacity-0 transition-[opacity,transform] duration-standard group-hover:translate-x-1 group-hover:translate-y-1 group-hover:opacity-100" />
        </span>

        {isLoading ? (
          <>
            <svg
              aria-hidden="true"
              className="h-4 w-4 animate-spin"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span className="sr-only">Chargement</span>
          </>
        ) : (
          <>
            {children}
            {icon ? (
              <span
                aria-hidden="true"
                className="transition-transform duration-micro ease-out-expo group-hover:translate-x-1"
              >
                {icon}
              </span>
            ) : null}
          </>
        )}
      </motion.button>
    );
  }
);
ButtonTech.displayName = "ButtonTech";

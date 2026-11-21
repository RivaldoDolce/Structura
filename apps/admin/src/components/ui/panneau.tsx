import { useId } from "react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Panneau : unité de composition du tableau de bord et des écrans de liste.
 *
 * Le titre est un vrai titre, pas une div en gras : un lecteur d'écran
 * parcourt la page par titres, et c'est ainsi qu'il trouve les sections.
 * L'identifiant est produit par `useId`, jamais dérivé du libellé — deux
 * panneaux « Journal » sur la même page ne peuvent pas partager un id.
 */
export interface PanneauProps {
  titre?: string;
  /** 2 sous le titre de page (h1) ; 3 pour un panneau imbriqué. */
  niveauTitre?: 2 | 3;
  /** Action secondaire alignée à droite du titre. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Panneau({ titre, niveauTitre = 2, action, className, children }: PanneauProps) {
  const idTitre = useId();
  const BaliseTitre = niveauTitre === 3 ? "h3" : "h2";

  return (
    <section
      aria-labelledby={titre ? idTitre : undefined}
      className={cn(
        "carte-lumiere panneau-hud border-ligne bg-surface shadow-panneau flex min-w-0 flex-col overflow-hidden rounded-lg border",
        className
      )}
    >
      {titre || action ? (
        /* Conteneur neutre, et non `<header>` : imbriqué dans une section,
           un header est interprété comme un second repère « banner » par les
           technologies d'assistance. Un panneau n'est pas un bandeau de page. */
        <div className="panneau-entete border-ligne flex items-center justify-between gap-3 border-b px-5 py-3">
          {titre ? (
            <BaliseTitre id={idTitre} className="text-encre text-sm font-semibold tracking-tight">
              {titre}
            </BaliseTitre>
          ) : (
            <span />
          )}
          {action}
        </div>
      ) : null}

      {children}
    </section>
  );
}

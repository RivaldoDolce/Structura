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
  /**
   * Cran de section (« 02 »), écrit en monospace avant le titre.
   * Un tableau de bord se parcourt dans un ordre connu ; le numéro rend cet
   * ordre lisible sans ajouter une ligne de texte par panneau.
   */
  indice?: string;
  className?: string;
  children: ReactNode;
}

export function Panneau({
  titre,
  niveauTitre = 2,
  action,
  indice,
  className,
  children,
}: PanneauProps) {
  const idTitre = useId();
  const BaliseTitre = niveauTitre === 3 ? "h3" : "h2";

  return (
    <section
      aria-labelledby={titre ? idTitre : undefined}
      className={cn(
        // Un panneau = une surface + un filet. Pas d'ombre, pas de projecteur
        // qui suit la souris : la hiérarchie se lit dans l'écart entre deux
        // crans de surface et dans le titre, pas dans la lumière.
        "border-ligne bg-surface flex min-w-0 flex-col overflow-hidden rounded-md border",
        className
      )}
    >
      {titre || action ? (
        /* Conteneur neutre, et non `<header>` : imbriqué dans une section,
           un header est interprété comme un second repère « banner » par les
           technologies d'assistance. Un panneau n'est pas un bandeau de page. */
        <div className="border-ligne flex items-center justify-between gap-3 border-b px-4 py-2.5">
          {titre ? (
            <span className="flex min-w-0 items-baseline gap-2">
              {indice ? (
                <span aria-hidden="true" className="indice-section">
                  {indice}
                </span>
              ) : null}
              <BaliseTitre
                id={idTitre}
                className="text-encre font-display text-sm leading-5 font-semibold"
              >
                {titre}
              </BaliseTitre>
            </span>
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

import type { ReactNode } from "react";

/**
 * Ossature commune des états d'écran.
 *
 * Un état n'est pas une phrase d'erreur : c'est une situation expliquée, un
 * titre qui dit où l'on est, une conséquence de ce que l'opérateur peut
 * faire, et une action unique. Ce gabarit garantit qu'aucun état ne se
 * réduit à du texte rouge au milieu d'une page.
 */
export interface MessageEtatProps {
  /** Illustration : décorative, elle double le titre sans le remplacer. */
  icone: ReactNode;
  titre: string;
  message: string;
  niveauTitre?: 2 | 3;
  action?: ReactNode;
}

export function MessageEtat({ icone, titre, message, niveauTitre = 2, action }: MessageEtatProps) {
  const BaliseTitre = niveauTitre === 3 ? "h3" : "h2";

  return (
    <div className="flex flex-col items-start gap-2.5 px-4 py-8">
      {/* Le signal de l'état est une pastille carrée filetee — un pictogramme
          dans un rond pastel est un ornement, pas un etat de système. */}
      <span
        aria-hidden="true"
        className="border-ligne bg-surface-2 text-encre-3 flex size-9 items-center justify-center rounded-xs border"
      >
        {icone}
      </span>

      <BaliseTitre className="text-encre font-display text-sm leading-5 font-semibold">
        {titre}
      </BaliseTitre>

      <p className="text-encre-2 max-w-md text-sm leading-relaxed text-pretty">{message}</p>

      {action ? <div className="mt-1.5">{action}</div> : null}
    </div>
  );
}

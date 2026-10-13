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
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span
        aria-hidden="true"
        className="bg-surface-2 text-encre-2 flex size-11 items-center justify-center rounded-full"
      >
        {icone}
      </span>

      <BaliseTitre className="text-encre text-base font-semibold tracking-tight">
        {titre}
      </BaliseTitre>

      <p className="text-encre-2 max-w-sm text-sm leading-relaxed">{message}</p>

      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

/**
 * Champ de saisie texte.
 *
 * Le libellé est toujours visible : un placeholder disparaît dès la saisie
 * et n'est jamais lu par un lecteur d'écran. L'erreur est rattachée au champ
 * par `aria-describedby` et annoncée par `aria-invalid` — la bordure rouge
 * seule ne dit rien à un daltonien, et rien du tout à un lecteur d'écran.
 */
export interface ChampProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "aria-invalid" | "aria-describedby"
> {
  id: string;
  label: string;
  erreur?: string;
  /** Precision d'usage : format attendu, exemple, contrainte. */
  indice?: string;
  obligatoire?: boolean;
}

export const Champ = forwardRef<HTMLInputElement, ChampProps>(function Champ(
  { id, label, erreur, indice, obligatoire = false, className, ...proprietes },
  reference
) {
  const idIndice = indice ? `${id}-indice` : undefined;
  const idErreur = erreur ? `${id}-erreur` : undefined;
  const descriptions = [idIndice, idErreur].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-encre text-sm font-medium">
        {label}
        {obligatoire ? (
          <span aria-hidden="true" className="text-danger">
            {" "}
            *
          </span>
        ) : null}
      </label>

      <input
        ref={reference}
        id={id}
        aria-invalid={erreur ? true : undefined}
        aria-required={obligatoire || undefined}
        aria-describedby={descriptions || undefined}
        className={cn(
          "bg-surface text-encre h-10 w-full rounded-md border px-3.5 text-sm transition-colors duration-150",
          "disabled:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-60",
          "placeholder:text-encre-3",
          erreur ? "border-danger" : "border-bordure",
          className
        )}
        {...proprietes}
      />

      {indice ? (
        <p id={idIndice} className="text-encre-2 text-xs leading-snug">
          {indice}
        </p>
      ) : null}

      {erreur ? (
        <p id={idErreur} className="text-danger text-xs leading-snug font-medium">
          {erreur}
        </p>
      ) : null}
    </div>
  );
});

import { forwardRef } from "react";
import type { TextareaHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

/**
 * Zone de saisie de texte long (description, note interne).
 *
 * Même contrat que le champ court : le libellé est visible, l'erreur est
 * rattachée par `aria-describedby` et annoncée par `aria-invalid`. La hauteur
 * minimale est posée en `rows` plutôt qu'en pixels pour que le texte garde une
 * proportion lisible quand la police système change.
 */
export interface ZoneProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  "id" | "aria-invalid" | "aria-describedby"
> {
  id: string;
  label: string;
  erreur?: string;
  indice?: string;
  obligatoire?: boolean;
}

export const Zone = forwardRef<HTMLTextAreaElement, ZoneProps>(function Zone(
  { id, label, erreur, indice, obligatoire = false, className, rows = 5, ...proprietes },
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

      <textarea
        ref={reference}
        id={id}
        rows={rows}
        aria-invalid={erreur ? true : undefined}
        aria-required={obligatoire || undefined}
        aria-describedby={descriptions || undefined}
        className={cn(
          "bg-surface text-encre w-full resize-y rounded-md border px-3.5 py-2.5 text-sm leading-relaxed transition-colors duration-150",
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

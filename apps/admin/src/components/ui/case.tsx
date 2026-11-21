import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

/**
 * Case à cocher accompagnée de son intitulé et, si besoin, de son effet.
 *
 * L'intitulé est enveloppé dans le `<label>` : cliquer le texte coche la case,
 * ce qui double la surface de clic et dispense de viser un carré de 16 pixels.
 * La mention d'effet est reliée par `aria-describedby` — « afficher dans la
 * navigation » ne dit pas à lui seul ce que la section devient quand on
 * décoche.
 */
export interface CaseProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "type" | "aria-invalid" | "aria-describedby"
> {
  id: string;
  label: string;
  erreur?: string;
  indice?: string;
}

export const Case = forwardRef<HTMLInputElement, CaseProps>(function Case(
  { id, label, erreur, indice, className, ...proprietes },
  reference
) {
  const idIndice = indice ? `${id}-indice` : undefined;
  const idErreur = erreur ? `${id}-erreur` : undefined;
  const descriptions = [idIndice, idErreur].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start gap-2.5">
        <input
          ref={reference}
          id={id}
          type="checkbox"
          aria-invalid={erreur ? true : undefined}
          aria-describedby={descriptions || undefined}
          className={cn(
            "accent-accent mt-0.5 size-4 shrink-0 rounded-sm",
            "outline-focus focus-visible:outline-2 focus-visible:outline-offset-2",
            className
          )}
          {...proprietes}
        />

        <label htmlFor={id} className="text-encre text-sm leading-snug font-medium">
          {label}
        </label>
      </div>

      {indice ? (
        <p id={idIndice} className="text-encre-2 pl-6.5 text-xs leading-snug">
          {indice}
        </p>
      ) : null}

      {erreur ? (
        <p id={idErreur} className="text-danger pl-6.5 text-xs leading-snug font-medium">
          {erreur}
        </p>
      ) : null}
    </div>
  );
});

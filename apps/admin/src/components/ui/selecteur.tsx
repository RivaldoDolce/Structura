import { forwardRef } from "react";
import type { SelectHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

/**
 * Sélecteur à liste déroulante.
 *
 * Même discipline que `Champ` : libellé toujours visible et rattaché par
 * `htmlFor`, erreur annoncée par `aria-invalid` et `aria-describedby` — une
 * bordure rouge seule ne dit rien à un lecteur d'écran. Le libellé est écrit
 * en toutes lettres dans chaque option : une liste d'identifiants ne se
 * parcourt pas.
 */
export interface OptionSelecteur {
  valeur: string;
  libelle: string;
}

export interface SelecteurProps
  extends Omit<
    SelectHTMLAttributes<HTMLSelectElement>,
    "id" | "value" | "onChange" | "children" | "aria-invalid" | "aria-describedby"
  > {
  id: string;
  label: string;
  valeur: string;
  options: readonly OptionSelecteur[];
  onChangement: (valeur: string) => void;
  erreur?: string;
  /** Précision d'usage : format attendu, exemple, contrainte. */
  indice?: string;
}

export const Selecteur = forwardRef<HTMLSelectElement, SelecteurProps>(function Selecteur(
  { id, label, valeur, options, onChangement, erreur, indice, className, ...proprietes },
  reference
) {
  const idIndice = indice ? `${id}-indice` : undefined;
  const idErreur = erreur ? `${id}-erreur` : undefined;
  const descriptions = [idIndice, idErreur].filter(Boolean).join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-encre text-sm font-medium">
        {label}
      </label>

      <select
        ref={reference}
        id={id}
        value={valeur}
        aria-invalid={erreur ? true : undefined}
        aria-describedby={descriptions || undefined}
        onChange={(evenement) => onChangement(evenement.target.value)}
        className={cn(
          "bg-surface text-encre h-10 w-full rounded-md border px-3.5 text-sm transition-colors duration-150",
          "disabled:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-60",
          erreur ? "border-danger" : "border-bordure",
          className
        )}
        {...proprietes}
      >
        {options.map((option) => (
          <option key={option.valeur} value={option.valeur}>
            {option.libelle}
          </option>
        ))}
      </select>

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

import { forwardRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/cn";

/**
 * Bouton d'action.
 *
 * Un seul Primary par écran (§44) : les autres actions sont secondaires ou
 * fantômes. Le libellé porte l'action et l'objet (« Publier la section »),
 * jamais un verbe seul. Pendant un envoi, le libellé reste affiché — un
 * bouton qui se réduit à un anneau fait sauter toute la mise en page — et
 * le clic est rendu inopérant pour ne jamais déclencher deux écritures.
 */
/**
 * Variantes.
 *
 * Le primaire est la matière de la marque : latérite pleine, sans dégradé ni
 * lueur. Une action d'écriture se reconnaît à sa couleur plate et à son
 * libellé, pas à un halo — trois boutons brillants sur un écran dense font
 * trois actions principales, donc aucune.
 */
const variantes = {
  primaire: "bouton-signal text-accent-encre",
  secondaire: "border border-bordure bg-surface text-encre hover:bg-surface-2",
  discret: "text-encre-2 hover:bg-surface-2 hover:text-encre",
  danger: "bouton-danger text-accent-encre",
} as const;

const tailles = {
  petit: "h-8 gap-1.5 px-3 text-xs",
  moyen: "h-9 gap-2 px-3.5 text-sm",
} as const;

export type VarianteBouton = keyof typeof variantes;

export interface BoutonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-busy"> {
  variante?: VarianteBouton;
  taille?: keyof typeof tailles;
  /** Icône décorative : le libellé porte déjà le sens. */
  icone?: ReactNode;
  /** En cours d'envoi : inerte et annoncé comme tel. */
  chargement?: boolean;
}

const socle =
  "inline-flex shrink-0 items-center justify-center rounded-md font-medium " +
  "transition-[background-color,background-image,border-color,color,opacity] duration-150 ease-out " +
  "select-none disabled:cursor-not-allowed disabled:opacity-55";

export const Bouton = forwardRef<HTMLButtonElement, BoutonProps>(function Bouton(
  {
    variante = "primaire",
    taille = "moyen",
    icone,
    chargement = false,
    className,
    children,
    disabled,
    type = "button",
    ...proprietes
  },
  reference
) {
  return (
    <button
      ref={reference}
      type={type}
      disabled={disabled || chargement}
      aria-busy={chargement || undefined}
      data-variante={variante}
      data-taille={taille}
      className={cn(socle, variantes[variante], tailles[taille], className)}
      {...proprietes}
    >
      {chargement ? (
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" strokeWidth={2} />
      ) : null}
      {icone && !chargement ? <span aria-hidden="true">{icone}</span> : null}
      {children}
    </button>
  );
});

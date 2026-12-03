import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/formatage";

/**
 * Cartouche technique : la signature du back-office (plan §9).
 *
 * Un bandeau d'en-tête en mono, fileté d'un trait d'accent, qui dit de quelle
 * ressource on parle, dans quel état elle est, sur quelles mesures, et quand on
 * l'a touchée pour la dernière fois — le vocabulaire blueprint de la marque.
 *
 * Tout y est **écrit** : la couleur ne porte jamais l'information seule, et la
 * mono ne l'est que par convention typographique. Un cartouche qui perdrait son
 * contenu resterait encore lisible, ce qui est exactement ce qu'on lui demande.
 *
 * Une seule signature pour tous les écrans de données : un second bandeau
 * technique, écrit dans un autre écran, serait deux langages pour la même idée.
 */
export interface MesureCartouche {
  libelle: string;
  valeur: string;
}

export interface CartoucheProps {
  /** Ce dont parle le bandeau : « Médiathèque », « Sections »… */
  reference: string;
  /** État courant, écrit en toutes lettres (« 14 actifs », « Lecture seule »). */
  statut: string;
  mesures?: readonly MesureCartouche[];
  /**
   * Dernière écriture connue de la ressource, telle qu'elle a eu lieu.
   *
   * `null` s'affiche « — » : une absence de date est un fait, pas une omission.
   * La signature doit dire ce qu'elle ignore.
   */
  misAJour: string | null;
  /** Précision d'usage : mocks et limites de la démonstration, par exemple. */
  note?: ReactNode;
  className?: string;
}

export function Cartouche({
  reference,
  statut,
  mesures = [],
  misAJour,
  note,
  className,
}: CartoucheProps) {
  return (
    <div
      className={cn(
        // Le cartouche est un bandeau d'instrument : une surface en retrait
        // (surface-2), un filet, et un liseré latérite de 2 px qui dit « ici on
        // cote la ressource ». Rien de mobile — la signature se reconnaît à sa
        // forme, pas à une lumière.
        "border-ligne bg-surface-2 carte-liser rounded-md border px-4 py-2.5",
        "flex flex-wrap items-center gap-x-4 gap-y-1.5",
        className
      )}
    >
      <span className="flex items-baseline gap-1.5">
        <MicroLabel>Réf</MicroLabel>
        <span className="text-encre font-mono text-xs font-semibold">
          {reference}
        </span>
      </span>

      <span className="flex items-baseline gap-1.5">
        <MicroLabel>Statut</MicroLabel>
        <span className="text-encre text-xs font-medium">{statut}</span>
      </span>

      <span className="flex items-baseline gap-1.5">
        <MicroLabel>Maj</MicroLabel>
        <span className="text-encre-2 font-mono text-xs tabular-nums">{formatDate(misAJour)}</span>
      </span>

      {mesures.length > 0 ? (
        <div
          role="group"
          aria-label="Mesures"
          // Les mesures se lisent sur leur propre rang, séparées du bandeau
          // d'identité par un filet : deux informations de nature différente
          // ne partagent pas la même ligne.
          className="border-ligne mt-2 border-t pt-2"
        >
          <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
            {mesures.map((mesure) => (
              <div key={mesure.libelle} className="flex items-baseline gap-1.5">
                <dt className="font-mono text-encre-3 text-xs font-medium tracking-[0.04em] uppercase">
                  {mesure.libelle}
                </dt>
                <dd className="text-encre font-mono text-xs font-medium tabular-nums">
                  {mesure.valeur}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {note ? (
        <p className="text-encre-2 mt-2 text-xs leading-snug text-pretty">{note}</p>
      ) : null}
    </div>
  );
}

/**
 * Micro-label de la signature.
 *
 * 11 px, majuscules, interlettrage ouvert : c'est un repère de lecture de
 * bandeau, pas un contenu — il porte le nom du champ et s'efface derrière.
 */
function MicroLabel({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-encre-3 font-medium tracking-[0.04em] uppercase text-xs">
      {children}
    </span>
  );
}
import { useNavigate } from "react-router-dom";

import { formatDate, formatFcfa } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { BadgePhaseChantier } from "./badge-phase-chantier";
import { BarreAvancement } from "./barre-avancement";

import type { Chantier } from "@/schemas/chantier";

/**
 * Chantiers sur téléphone — la liste repensée pour le pouce, pas le tableau
 * rendu défilable.
 *
 * Un tableau de sept colonnes sur un écran de 390 px devient une bande
 * horizontale qu'on fait glisser pour lire une ligne : chaque comparaison
 * demande un geste. La carte, elle, tient l'information d'une phase à l'autre
 * sans défilement, et sa surface entière est la cible — 44 px au minimum, un
 * seul appui pour ouvrir le dossier.
 *
 * L'ordre de lecture est celui d'un chef de projet sur site : la référence
 * d'abord (c'est ce qu'on cherche dans un carnet), puis la phase et
 * l'avancement (où on en est), puis l'argent et la date (ce qui engage).
 *
 * Le tableau reste la forme de travail sur desktop, où les colonnes se
 * comparent ligne à ligne. Les deux sont rendus, jamais l'un traduisant
 * l'autre à la sauvette : ce sont deux lectures différentes des mêmes lignes.
 */
export interface ProprietesCartes {
  chantiers: readonly Chantier[];
}

export function CartesChantiers({ chantiers }: ProprietesCartes) {
  const naviguer = useNavigate();

  return (
    <ul
      aria-label="Chantiers, présentation mobile"
      className="flex flex-col gap-2 lg:hidden"
    >
      {chantiers.map((chantier) => (
        <li key={chantier.id}>
          <button
            type="button"
            onClick={() => naviguer(cheminAdmin(`/chantiers/${chantier.id}`))}
            className="border-ligne bg-surface active:bg-surface-2 w-full rounded-md border p-3 text-left transition-colors duration-100"
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-encre-2 font-mono text-xs whitespace-nowrap">
                {chantier.reference}
              </span>
              <BadgePhaseChantier phase={chantier.phase} />
            </span>

            <span className="text-encre mt-1.5 block text-sm leading-5 font-medium">
              {chantier.titre}
            </span>
            <span className="text-encre-3 block truncate text-xs">
              {chantier.localisation} · {chantier.clientNom}
            </span>

            <span className="mt-2.5 block">
              <BarreAvancement
                valeur={chantier.pourcentageAvancement}
                etiquette={`Avancement de ${chantier.reference}`}
              />
            </span>

            <span className="border-ligne mt-2.5 flex items-baseline justify-between gap-2 border-t pt-2">
              <span className="text-encre font-mono text-xs whitespace-nowrap tabular-nums">
                {chantier.budgetTotal === null ? "Budget à engager" : formatFcfa(chantier.budgetTotal)}
              </span>
              <span className="text-encre-3 font-mono text-xs whitespace-nowrap tabular-nums">
                fin {formatDate(chantier.dateFinPrevue)}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

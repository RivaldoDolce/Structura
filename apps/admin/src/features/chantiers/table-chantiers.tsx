import { useNavigate } from "react-router-dom";

import { Bouton, Panneau } from "@/components/ui";
import { formatDate, formatFcfa } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { BadgePhaseChantier } from "./badge-phase-chantier";

import type { Chantier } from "@/schemas/chantier";

export interface TableChantiersProps {
  chantiers: Chantier[];
}

/** Liste de supervision : la référence ouvre le dossier du chantier. */
export function TableChantiers({ chantiers }: TableChantiersProps) {
  const naviguer = useNavigate();

  function ouvrir(chantier: Chantier): void {
    naviguer(cheminAdmin(`/chantiers/${chantier.id}`));
  }

  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">
          Chantiers en cours
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            Chantiers, phase en cours d’abord, livrés en fin de liste
          </caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Référence</EnTete>
              <EnTete>Chantier</EnTete>
              <EnTete>Client</EnTete>
              <EnTete>Phase</EnTete>
              <EnTete>Avancement</EnTete>
              <EnTete aligne="droite">Budget</EnTete>
              <EnTete>Fin prévue</EnTete>
              <EnTete aligne="droite">Dossier</EnTete>
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {chantiers.map((chantier) => (
              <tr key={chantier.id} className="border-ligne border-b">
                <td className="text-encre px-4 py-2.5 font-medium tabular-nums">
                  {chantier.reference}
                </td>
                <td className="px-4 py-2.5">
                  <button
                    type="button"
                    className="text-encre text-left font-medium hover:underline"
                    onClick={() => ouvrir(chantier)}
                  >
                    {chantier.titre}
                  </button>
                  <p className="text-encre-3 mt-0.5 text-xs">
                    {chantier.localisation}
                  </p>
                </td>
                <td className="text-encre-2 px-4 py-2.5">{chantier.clientNom}</td>
                <td className="px-4 py-2.5">
                  <BadgePhaseChantier phase={chantier.phase} />
                </td>
                <td className="px-4 py-2.5">
                  <BarreAvancement
                    valeur={chantier.pourcentageAvancement}
                    etiquette={`Avancement de ${chantier.reference}`}
                  />
                </td>
                <td className="text-encre-2 px-4 py-2.5 text-right tabular-nums">
                  {chantier.budgetTotal === null
                    ? "—"
                    : formatFcfa(chantier.budgetTotal)}
                </td>
                <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                  {formatDate(chantier.dateFinPrevue)}
                </td>
                <td className="px-4 py-2.5 text-right">
                  <Bouton
                    variante="secondaire"
                    taille="petit"
                    onClick={() => ouvrir(chantier)}
                  >
                    Ouvrir
                  </Bouton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panneau>
  );
}

/** Barre d’avancement accessible : la valeur est lue, pas seulement peinte. */
export function BarreAvancement({
  valeur,
  etiquette,
}: {
  valeur: number;
  etiquette: string;
}) {
  return (
    <div className="flex min-w-32 items-center gap-2">
      <div
        role="progressbar"
        aria-label={etiquette}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={valeur}
        className="bg-surface-2 h-1.5 flex-1 overflow-hidden rounded-full"
      >
        <div
          className="bg-accent h-full rounded-full transition-[width] duration-300 ease-out"
          style={{ width: `${valeur}%` }}
        />
      </div>
      <span className="text-encre-2 w-9 text-right text-xs tabular-nums">
        {valeur} %
      </span>
    </div>
  );
}

function EnTete({ children, aligne }: { children: string; aligne?: "droite" }) {
  return (
    <th
      scope="col"
      className={
        aligne === "droite"
          ? "text-encre-2 px-4 py-2 text-right text-xs font-semibold tracking-wide uppercase"
          : "text-encre-2 px-4 py-2 text-xs font-semibold tracking-wide uppercase"
      }
    >
      {children}
    </th>
  );
}

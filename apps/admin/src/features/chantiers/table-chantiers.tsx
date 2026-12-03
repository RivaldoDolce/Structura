import { useNavigate } from "react-router-dom";

import { cn } from "@/lib/cn";

import { Panneau } from "@/components/ui";
import { formatDate, formatFcfa } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { BadgePhaseChantier } from "./badge-phase-chantier";
import { BarreAvancement } from "./barre-avancement";
import { CartesChantiers } from "./cartes-chantiers";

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
        <h2 className="text-encre font-display text-sm leading-5 font-semibold">
          Chantiers en cours
        </h2>
      </div>

      {/* Deux formes, deux usages : la carte se touche sur place,
          le tableau se compare colonne à colonne. */}
      <CartesChantiers chantiers={chantiers} />

      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[66rem] border-collapse text-sm">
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
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {chantiers.map((chantier) => (
              <tr key={chantier.id}>
                <td className="text-encre px-4 py-2 font-mono text-xs font-medium">
                  {chantier.reference}
                </td>
                <td className="px-4 py-2 min-w-[15rem]">
                  <button
                    type="button"
                    className="text-encre text-left font-medium underline-offset-2 hover:underline"
                    onClick={() => ouvrir(chantier)}
                  >
                    {chantier.titre}
                  </button>
                  <p className="text-encre-3 mt-0.5 text-xs">{chantier.localisation}</p>
                </td>
                <td className="text-encre-2 px-4 py-2">{chantier.clientNom}</td>
                <td className="px-4 py-2">
                  <BadgePhaseChantier phase={chantier.phase} />
                </td>
                <td className="px-4 py-2">
                  <BarreAvancement
                    valeur={chantier.pourcentageAvancement}
                    etiquette={`Avancement de ${chantier.reference}`}
                  />
                </td>
                <td className="text-encre-2 px-4 py-2 text-right whitespace-nowrap">
                  {chantier.budgetTotal === null
                    ? "—"
                    : formatFcfa(chantier.budgetTotal)}
                </td>
                <td className="text-encre-2 px-4 py-2 font-mono text-xs">
                  {formatDate(chantier.dateFinPrevue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panneau>
  );
}


/**
 * Colonne d'entete. Le style de la cote (mono, capitales, encre tertiaire) est
 * porté par la feuille de style : une seule écriture pour toutes les tables de
 * la console. Ici ne reste que l'alignement, qui est une décision de colonne.
 */
function EnTete({ children, aligne }: { children: string; aligne?: "droite" }) {
  return (
    <th scope="col" className={cn("px-4 py-2", aligne === "droite" && "text-right")}>
      {children}
    </th>
  );
}

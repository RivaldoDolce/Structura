import { useNavigate } from "react-router-dom";

import { Bouton, Panneau } from "@/components/ui";
import { formatDate, formatFcfa } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { ActionsDevis } from "./actions-devis";
import { BadgeStatutDevis } from "./badge-statut-devis";

import type { CapacitesDevis } from "./capacites";
import type { ActionsDevis as ActionsDevisType } from "./use-devis-ecran";
import type { Devis } from "@/schemas/devis";

export interface TableDevisProps {
  devis: Devis[];
  capacites: CapacitesDevis;
  actions: ActionsDevisType;
  colonneActions: boolean;
}

export function TableDevis({
  devis,
  capacites,
  actions,
  colonneActions,
}: TableDevisProps) {
  const naviguer = useNavigate();

  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">
          Liste des devis
        </h2>
        {capacites.creer ? (
          <Bouton
            variante="primaire"
            taille="petit"
            onClick={() => naviguer(cheminAdmin("/devis/nouveau"))}
          >
            Nouveau devis
          </Bouton>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            Devis, dernière modification d'abord
          </caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Référence</EnTete>
              <EnTete>Client</EnTete>
              <EnTete>Statut</EnTete>
              <EnTete>Expiration</EnTete>
              <EnTete aligne="droite">Montant estimé</EnTete>
              <EnTete aligne="droite">Montant final</EnTete>
              <EnTete>PDF</EnTete>
              <EnTete>Modifié le</EnTete>
              {colonneActions ? <EnTete aligne="droite">Actions</EnTete> : null}
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {devis.map((fiche) => (
              <tr key={fiche.id} className="border-ligne border-b">
                <td className="text-encre px-4 py-2.5 font-medium tabular-nums">
                  {fiche.reference}
                </td>
                <td className="text-encre px-4 py-2.5">
                  <a
                    href={cheminAdmin(`/devis/${fiche.id}`)}
                    className="text-encre hover:underline"
                  >
                    {fiche.clientNom}
                  </a>
                </td>
                <td className="px-4 py-2.5">
                  <BadgeStatutDevis statut={fiche.statut} />
                </td>
                <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                  {formatDate(fiche.expiration)}
                </td>
                <td className="text-encre-2 px-4 py-2.5 text-right tabular-nums">
                  {formatFcfa(fiche.montantEstime)}
                </td>
                <td className="text-encre-2 px-4 py-2.5 text-right tabular-nums">
                  {fiche.montantFinal === null ? "—" : formatFcfa(fiche.montantFinal)}
                </td>
                <td className="text-encre-2 px-4 py-2.5 text-sm">
                  {fiche.pdf === null ? "—" : "PDF"}
                </td>
                <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                  {formatDate(fiche.misAJourLe)}
                </td>
                {colonneActions ? (
                  <td className="px-4 py-2.5">
                    <ActionsDevis
                      devis={fiche}
                      capacites={capacites}
                      actions={actions}
                    />
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panneau>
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

import { useNavigate } from "react-router-dom";

import { Panneau } from "@/components/ui";
import { LIBELLES_TYPES_COMMANDE } from "@/domaine/commerce";
import { formatDate, formatFcfa } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { ActionsCommande } from "./actions-commande";
import { BadgeStatutCommande } from "./badge-statut-commande";

import type { CapacitesCommerce } from "./capacites";
import type { ActionsCommerce } from "./use-commerce-ecran";
import type { Commande } from "@/schemas/commerce";

export interface TableCommandesProps {
  commandes: Commande[];
  capacites: CapacitesCommerce;
  actions: ActionsCommerce;
  colonneActions: boolean;
}

/** Liste des commandes : le nom du client mène au détail, la ligne reste compacte. */
export function TableCommandes({
  commandes,
  capacites,
  actions,
  colonneActions,
}: TableCommandesProps) {
  const naviguer = useNavigate();

  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">
          Liste des commandes
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            Commandes, dernière modification d’abord
          </caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Référence</EnTete>
              <EnTete>Client</EnTete>
              <EnTete>Type</EnTete>
              <EnTete>Statut</EnTete>
              <EnTete aligne="droite">Total</EnTete>
              <EnTete aligne="droite">Encaissé</EnTete>
              <EnTete>Modifiée le</EnTete>
              {colonneActions ? <EnTete aligne="droite">Actions</EnTete> : null}
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {commandes.map((commande) => (
              <tr key={commande.id} className="border-ligne border-b">
                <td className="text-encre px-4 py-2.5 font-medium tabular-nums">
                  {commande.reference}
                </td>
                <td className="text-encre px-4 py-2.5">
                  <button
                    type="button"
                    className="text-encre text-left hover:underline"
                    onClick={() =>
                      naviguer(cheminAdmin(`/commandes/${commande.id}`))
                    }
                  >
                    {commande.clientNom}
                  </button>
                </td>
                <td className="text-encre-2 px-4 py-2.5">
                  {LIBELLES_TYPES_COMMANDE[commande.type]}
                </td>
                <td className="px-4 py-2.5">
                  <BadgeStatutCommande statut={commande.statut} />
                </td>
                <td className="text-encre-2 px-4 py-2.5 text-right tabular-nums">
                  {formatFcfa(commande.montantTotalFcfa)}
                </td>
                <td className="text-encre-2 px-4 py-2.5 text-right tabular-nums">
                  {formatFcfa(commande.montantPayeFcfa)}
                </td>
                <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                  {formatDate(commande.misAJourLe)}
                </td>
                {colonneActions ? (
                  <td className="px-4 py-2.5">
                    <ActionsCommande
                      commande={commande}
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

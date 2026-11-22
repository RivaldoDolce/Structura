import { useState } from "react";

import { Bouton, Panneau } from "@/components/ui";
import { LIBELLES_MOYENS_PAIEMENT } from "@/domaine/commerce";
import { formatDate, formatFcfa } from "@/lib/formatage";

import { ActionsPaiement } from "./actions-paiement";
import { BadgeStatutPaiement } from "./badge-statut-paiement";
import { DialoguePreuvePaiement } from "./dialogue-preuve-paiement";

import type { CapacitesCommerce } from "./capacites";
import type { ActionsCommerce } from "./use-commerce-ecran";
import type { Commande, Paiement } from "@/schemas/commerce";

export interface TablePaiementsProps {
  paiements: Paiement[];
  commandes: readonly Commande[];
  capacites: CapacitesCommerce;
  actions: ActionsCommerce;
  colonneActions: boolean;
}

/** Liste des paiements : référence CinetPay, commande, montant et preuve. */
export function TablePaiements({
  paiements,
  commandes,
  capacites,
  actions,
  colonneActions,
}: TablePaiementsProps) {
  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">
          Liste des paiements
        </h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            Paiements, plus récent d’abord
          </caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Référence CinetPay</EnTete>
              <EnTete>Commande</EnTete>
              <EnTete>Client</EnTete>
              <EnTete aligne="droite">Montant</EnTete>
              <EnTete>Moyen</EnTete>
              <EnTete>Statut</EnTete>
              <EnTete>Reçu le</EnTete>
              <EnTete aligne="droite">Preuve</EnTete>
              {colonneActions ? <EnTete aligne="droite">Actions</EnTete> : null}
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {paiements.map((paiement) => {
              const commande =
                commandes.find((candidat) => candidat.id === paiement.commandeId) ??
                null;

              return (
                <tr key={paiement.id} className="border-ligne border-b">
                  <td className="text-encre px-4 py-2.5 font-mono text-xs">
                    {paiement.referenceCinetpay ?? "—"}
                  </td>
                  <td className="text-encre-2 px-4 py-2.5 font-mono text-xs">
                    {paiement.commandeReference}
                  </td>
                  <td className="text-encre px-4 py-2.5">{paiement.clientNom}</td>
                  <td className="text-encre-2 px-4 py-2.5 text-right tabular-nums">
                    {formatFcfa(paiement.montantFcfa)}
                  </td>
                  <td className="text-encre-2 px-4 py-2.5">
                    {LIBELLES_MOYENS_PAIEMENT[paiement.moyen]}
                  </td>
                  <td className="px-4 py-2.5">
                    <BadgeStatutPaiement statut={paiement.statut} />
                  </td>
                  <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                    {formatDate(paiement.recuLe)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <CellulePreuve paiement={paiement} />
                  </td>
                  {colonneActions ? (
                    <td className="px-4 py-2.5">
                      <ActionsPaiement
                        paiement={paiement}
                        commande={commande}
                        paiements={paiements}
                        capacites={capacites}
                        actions={actions}
                      />
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panneau>
  );
}

/** Ouvre la preuve d’une ligne sans faire remonter l’état à toute la table. */
function CellulePreuve({ paiement }: { paiement: Paiement }) {
  const [ouverte, setOuverte] = useState(false);
  const indisponible = paiement.referenceCinetpay === null && paiement.preuveUrl === null;

  return (
    <>
      <Bouton
        variante="discret"
        taille="petit"
        disabled={indisponible}
        aria-label={`Voir la preuve du paiement ${paiement.referenceCinetpay ?? paiement.id}`}
        onClick={() => setOuverte(true)}
      >
        Preuve
      </Bouton>
      {ouverte ? (
        <DialoguePreuvePaiement
          paiement={paiement}
          onFermer={() => setOuverte(false)}
        />
      ) : null}
    </>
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

import { useNavigate } from "react-router-dom";

import { Bouton, Panneau } from "@/components/ui";
import { formatDate, formatFcfa } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { ActionsLead } from "./actions-lead";
import { BadgeStatutLead } from "./badge-statut-lead";

import type { CapacitesLeads } from "./capacites";
import type { ActionsLeads } from "./use-leads-ecran";
import type { Lead } from "@/schemas/leads";

export interface TableLeadsProps {
  leads: Lead[];
  capacites: CapacitesLeads;
  actions: ActionsLeads;
  colonneActions: boolean;
}

export function TableLeads({
  leads,
  capacites,
  actions,
  colonneActions,
}: TableLeadsProps) {
  const naviguer = useNavigate();

  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">
          Liste des leads
        </h2>
        {capacites.creer ? (
          <Bouton
            variante="primaire"
            taille="petit"
            onClick={() => naviguer(cheminAdmin("/leads/nouveau"))}
          >
            Nouveau lead
          </Bouton>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            Leads, dernière activité d'abord
          </caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Référence</EnTete>
              <EnTete>Nom</EnTete>
              <EnTete>Source</EnTete>
              <EnTete>Statut</EnTete>
              <EnTete aligne="droite">Score</EnTete>
              <EnTete aligne="droite">Budget</EnTete>
              <EnTete>Ville</EnTete>
              <EnTete>Assigné</EnTete>
              <EnTete>Dernière activité</EnTete>
              {colonneActions ? <EnTete aligne="droite">Actions</EnTete> : null}
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {leads.map((lead) => (
              <tr key={lead.id} className="border-ligne border-b">
                <td className="px-4 py-2.5 text-encre tabular-nums font-medium">
                  {lead.reference}
                </td>
                <td className="px-4 py-2.5 text-encre">
                  <a
                    href={cheminAdmin(`/leads/${lead.id}`)}
                    className="text-encre hover:underline"
                  >
                    {lead.nom}
                  </a>
                </td>
                <td className="text-encre-2 px-4 py-2.5 text-sm">
                  {lead.source === "WHATSAPP" ? "WhatsApp" : lead.source === "FORMULAIRE" ? "Formulaire" : lead.source === "APPEL" ? "Appel" : "Email"}
                </td>
                <td className="px-4 py-2.5">
                  <BadgeStatutLead statut={lead.statut} />
                </td>
                <td className="text-encre-2 px-4 py-2.5 tabular-nums text-right">
                  {lead.score ?? "—"}
                </td>
                <td className="text-encre-2 px-4 py-2.5 tabular-nums text-right">
                  {lead.budget !== null ? formatFcfa(lead.budget) : "—"}
                </td>
                <td className="text-encre-2 px-4 py-2.5 text-sm">
                  {lead.ville ?? "—"}
                </td>
                <td className="text-encre-2 px-4 py-2.5 text-sm">
                  {lead.assigne ?? "—"}
                </td>
                <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                  {formatDate(lead.derniereActivite ?? lead.misAJourLe)}
                </td>
                {colonneActions ? (
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <ActionsLead
                        lead={lead}
                        capacites={capacites}
                        actions={actions}
                      />
                    </div>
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

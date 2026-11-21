import { useState } from "react";

import { Bouton, ConfirmationAction } from "@/components/ui";

import type { CapacitesLeads } from "./capacites";
import type { ActionsLeads } from "./use-leads-ecran";
import type { Lead } from "@/schemas/leads";

export interface ActionsLeadProps {
  lead: Lead;
  capacites: CapacitesLeads;
  actions: ActionsLeads;
}

type ActionEnCours = "qualifier" | "depublier" | "convertir" | "perdre";

export function ActionsLead({
  lead,
  capacites,
  actions,
}: ActionsLeadProps) {
  const [enCours, setEnCours] = useState<ActionEnCours | null>(null);
  const [confirmation, setConfirmation] = useState<
    "depublier" | "convertir" | "perdre" | null
  >(null);

  const occupee = enCours !== null;

  async function lancer(nom: ActionEnCours, action: () => Promise<void>): Promise<void> {
    setEnCours(nom);
    try {
      await action();
    } finally {
      setEnCours(null);
    }
  }

  if (lead.statut === "CONVERTI") {
    return <span className="text-encre-3">—</span>;
  }

  return (
    <div className="flex items-center justify-end gap-1">
      {capacites.qualifier && lead.statut === "NOUVEAU" ? (
        <Bouton
          variante="primaire"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "qualifier"}
          onClick={() => void lancer("qualifier", () => actions.qualifier(lead))}
        >
          Qualifier
        </Bouton>
      ) : null}

      {capacites.depublier && lead.statut === "QUALIFIE" ? (
        <Bouton
          variante="secondaire"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "depublier"}
          onClick={() => setConfirmation("depublier")}
        >
          Nouveau
        </Bouton>
      ) : null}

      {capacites.convertir && lead.statut === "QUALIFIE" ? (
        <Bouton
          variante="discret"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "convertir"}
          onClick={() => setConfirmation("convertir")}
        >
          Convertir
        </Bouton>
      ) : null}

      {capacites.perdre && lead.statut !== "PERDU" ? (
        <Bouton
          variante="discret"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "perdre"}
          onClick={() => setConfirmation("perdre")}
        >
          Perdu
        </Bouton>
      ) : null}

      {confirmation === "depublier" ? (
        <ConfirmationAction
          titre={`Remettre « ${lead.nom} » en nouveau ?`}
          consequence="Le lead repassera en statut nouveau."
          libelleConfirmer="Confirmer"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("depublier", () => actions.depublier(lead));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "convertir" ? (
        <ConfirmationAction
          titre={`Convertir « ${lead.nom} » ?`}
          consequence="Le lead deviendra un client. Cette action est irréversible."
          libelleConfirmer="Confirmer la conversion"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("convertir", () => actions.convertir(lead));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "perdre" ? (
        <ConfirmationAction
          titre={`Marquer « ${lead.nom} » comme perdu ?`}
          consequence="Le lead sera marqué comme perdu et ne sera plus relancé."
          libelleConfirmer="Confirmer"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("perdre", () => actions.perdre(lead));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}
    </div>
  );
}

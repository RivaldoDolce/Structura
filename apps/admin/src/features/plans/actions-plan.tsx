import { useState } from "react";

import { Bouton, ConfirmationAction } from "@/components/ui";
import { raisonRefusPublicationPlan } from "@/domaine/plan";

import type { CapacitesPlans } from "./capacites";
import type { ActionsPlans } from "./use-plans-ecran";
import type { Plan } from "@/schemas/plan";

/**
 * Actions d'une ligne de catalogue.
 *
 * Deux principes, les mêmes que pour le portfolio :
 *
 * — Aucune action impossible n'est offerte. Un plan qui ne remplit pas les
 *   conditions de publication le dit par un bouton désactivé et son motif.
 * — Ce qui retire le plan de la vente se confirme. Publier s'exécute
 *   directement : la ligne montre déjà la référence, le type et le prix de ce
 *   qui sera publié.
 */
export interface ActionsPlanProps {
  plan: Plan;
  capacites: CapacitesPlans;
  actions: ActionsPlans;
}

type ActionEnCours = "publier" | "depublier" | "archiver";

export function ActionsPlan({ plan, capacites, actions }: ActionsPlanProps) {
  const [enCours, setEnCours] = useState<ActionEnCours | null>(null);
  const [confirmation, setConfirmation] = useState<"depublier" | "archiver" | null>(null);

  const occupee = enCours !== null;

  async function lancer(nom: ActionEnCours, action: () => Promise<void>): Promise<void> {
    setEnCours(nom);
    try {
      await action();
    } finally {
      setEnCours(null);
    }
  }

  // Un plan archivé n'a plus de statut éditorial : proposer un geste
  // laisserait croire qu'un retour en arrière tient dans un clic.
  if (plan.statut === "ARCHIVE") {
    return <span className="text-encre-3">—</span>;
  }

  const publie = plan.statut === "PUBLIE";
  const refus = raisonRefusPublicationPlan(plan);

  return (
    <div className="flex items-center justify-end gap-1">
      {capacites.publier ? (
        publie ? (
          <Bouton
            variante="secondaire"
            taille="petit"
            disabled={occupee}
            chargement={enCours === "depublier"}
            onClick={() => setConfirmation("depublier")}
          >
            Dépublier
          </Bouton>
        ) : (
          <Bouton
            variante="primaire"
            taille="petit"
            disabled={occupee || refus !== null}
            title={refus ?? undefined}
            chargement={enCours === "publier"}
            onClick={() => void lancer("publier", () => actions.publier(plan))}
          >
            Publier
          </Bouton>
        )
      ) : null}

      {capacites.archiver ? (
        <Bouton
          variante="discret"
          taille="petit"
          disabled={occupee}
          onClick={() => setConfirmation("archiver")}
        >
          Archiver
        </Bouton>
      ) : null}

      {confirmation === "depublier" ? (
        <ConfirmationAction
          titre={`Dépublier « ${plan.titre} » ?`}
          consequence="Le plan repassera en brouillon : il ne sera plus proposé au catalogue. Les données sont conservées ; le republier le rendra de nouveau publiable."
          libelleConfirmer="Confirmer la dépublication"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("depublier", () => actions.depublier(plan));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "archiver" ? (
        <ConfirmationAction
          titre={`Archiver « ${plan.titre} » ?`}
          consequence="Le plan ne sera plus publiable et restera consultable dans la liste en filtrant sur les archivés. Aucune restauration n'est proposée dans cette version."
          libelleConfirmer="Confirmer l'archivage"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("archiver", () => actions.archiver(plan));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}
    </div>
  );
}

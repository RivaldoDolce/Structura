import { useState } from "react";

import { Bouton, ConfirmationAction } from "@/components/ui";
import { raisonRefusPublicationBien } from "@/domaine/immobilier";

import type { CapacitesImmobilier } from "./capacites";
import type { ActionsBiens } from "./use-biens-ecran";
import type { BienImmobilier } from "@/schemas/immobilier";

export interface ActionsBienProps {
  bien: BienImmobilier;
  capacites: CapacitesImmobilier;
  actions: ActionsBiens;
}

type ActionEnCours = "publier" | "depublier" | "archiver";

export function ActionsBien({
  bien,
  capacites,
  actions,
}: ActionsBienProps) {
  const [enCours, setEnCours] = useState<ActionEnCours | null>(null);
  const [confirmation, setConfirmation] = useState<
    "depublier" | "archiver" | null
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

  if (bien.statut === "ARCHIVE") {
    return <span className="text-encre-3">—</span>;
  }

  const publie = bien.statut === "PUBLIE";
  const refus = raisonRefusPublicationBien(bien);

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
            onClick={() => void lancer("publier", () => actions.publier(bien))}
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
          titre={`Dépublier « ${bien.titre} » ?`}
          consequence="Le bien repassera en brouillon : il ne sera plus proposé aux annonces. Les données sont conservées ; le republier le rendra de nouveau publiable."
          libelleConfirmer="Confirmer la dépublication"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("depublier", () => actions.depublier(bien));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "archiver" ? (
        <ConfirmationAction
          titre={`Archiver « ${bien.titre} » ?`}
          consequence="Le bien ne sera plus publiable et restera consultable dans la liste en filtrant sur les archivés. Aucune restauration n'est proposée dans cette version."
          libelleConfirmer="Confirmer l'archivage"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("archiver", () => actions.archiver(bien));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}
    </div>
  );
}

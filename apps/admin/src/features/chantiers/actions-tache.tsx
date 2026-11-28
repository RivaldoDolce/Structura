import { useState } from "react";

import { Bouton, ConfirmationAction } from "@/components/ui";

import type { CapacitesChantiers } from "./capacites";
import type { ActionsDossierChantier } from "./use-dossier-chantier";
import type { StatutTache, Tache } from "@/schemas/chantier";

/**
 * Actions d’une tâche.
 *
 * Le statut décide des gestes proposés. Terminer ou annuler se confirment ;
 * démarrer, mettre en attente et reprendre s’exécutent directement, la ligne
 * indiquant déjà de quelle tâche il s’agit. Une tâche close n’offre plus rien.
 */
export interface ActionsTacheProps {
  tache: Tache;
  capacites: CapacitesChantiers;
  actions: ActionsDossierChantier;
  onModifier: (tache: Tache) => void;
}

type Confirmation = "terminer" | "annuler";

export function ActionsTache({
  tache,
  capacites,
  actions,
  onModifier,
}: ActionsTacheProps) {
  const [enCours, setEnCours] = useState<StatutTache | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const occupee = enCours !== null;

  async function changer(statut: StatutTache): Promise<void> {
    setEnCours(statut);
    try {
      await actions.changerStatutTache(tache, statut);
    } finally {
      setEnCours(null);
    }
  }

  if (!capacites.modifierTache || tache.statut === "TERMINEE" || tache.statut === "ANNULEE") {
    return <span className="text-encre-3">—</span>;
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {tache.statut === "A_FAIRE" ? (
        <Bouton
          variante="primaire"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "EN_COURS"}
          onClick={() => void changer("EN_COURS")}
        >
          Démarrer
        </Bouton>
      ) : null}

      {tache.statut === "EN_COURS" ? (
        <>
          <Bouton
            variante="primaire"
            taille="petit"
            disabled={occupee}
            onClick={() => setConfirmation("terminer")}
          >
            Terminer
          </Bouton>
          <Bouton
            variante="discret"
            taille="petit"
            disabled={occupee}
            chargement={enCours === "EN_ATTENTE"}
            onClick={() => void changer("EN_ATTENTE")}
          >
            En attente
          </Bouton>
        </>
      ) : null}

      {tache.statut === "EN_ATTENTE" ? (
        <Bouton
          variante="primaire"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "EN_COURS"}
          onClick={() => void changer("EN_COURS")}
        >
          Reprendre
        </Bouton>
      ) : null}

      <Bouton
        variante="discret"
        taille="petit"
        disabled={occupee}
        onClick={() => onModifier(tache)}
      >
        Modifier
      </Bouton>

      <Bouton
        variante="discret"
        taille="petit"
        disabled={occupee}
        onClick={() => setConfirmation("annuler")}
      >
        Annuler
      </Bouton>

      {confirmation === "terminer" ? (
        <ConfirmationAction
          titre={`Terminer la tâche « ${tache.titre} » ?`}
          consequence="La tâche sera close et ne pourra plus être modifiée."
          libelleConfirmer="Confirmer la fin"
          onConfirmer={() => {
            setConfirmation(null);
            void changer("TERMINEE");
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "annuler" ? (
        <ConfirmationAction
          titre={`Annuler la tâche « ${tache.titre} » ?`}
          consequence="La tâche sera close comme annulée. Cette décision est définitive."
          libelleConfirmer="Confirmer l’annulation"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void changer("ANNULEE");
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}
    </div>
  );
}


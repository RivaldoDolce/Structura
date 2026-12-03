import { useState } from "react";
import type { ReactNode } from "react";

import { Ban, Clock, Pencil, Play, SquareCheck, Undo2 } from "lucide-react";

import { Bouton, ConfirmationAction } from "@/components/ui";

import type { CapacitesChantiers } from "./capacites";
import type { ActionsDossierChantier } from "./use-dossier-chantier";
import type { StatutTache, Tache } from "@/schemas/chantier";

/**
 * Actions d’une tâche.
 *
 * Une seule action principale écrite (démarrer, terminer, reprendre), puis
 * les gestes secondaires en icônes nommées : quatre libellés empilés dans une
 * colonne de 120 px cassent la ligne et nobody lit « En attente » à côté de
 * « Modifier ». Chaque icône porte un `aria-label` et un `title` — le nom est
 * dans l'accessibilité et dans l'infobulle, pas dans la mise en page.
 *
 * Terminer et annuler se confirment ; démarrer, mettre en attente et reprendre
 * s’exécutent directement, la ligne indiquant déjà de quelle tâche il s’agit.
 * Une tâche close n’offre plus rien.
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
    <div className="flex items-center justify-end gap-1">
      {tache.statut === "A_FAIRE" ? (
        <Bouton
          variante="primaire"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "EN_COURS"}
          icone={<Play aria-hidden="true" className="size-3.5" strokeWidth={1.75} />}
          onClick={() => void changer("EN_COURS")}
        >
          Démarrer
        </Bouton>
      ) : null}

      {tache.statut === "EN_COURS" ? (
        <Bouton
          variante="primaire"
          taille="petit"
          disabled={occupee}
          icone={<SquareCheck aria-hidden="true" className="size-3.5" strokeWidth={1.75} />}
          onClick={() => setConfirmation("terminer")}
        >
          Terminer
        </Bouton>
      ) : null}

      {tache.statut === "EN_COURS" ? (
        <BoutonIcone
          libelle="Mettre en attente"
          disabled={occupee}
          chargement={enCours === "EN_ATTENTE"}
          onClick={() => void changer("EN_ATTENTE")}
        >
          <Clock aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </BoutonIcone>
      ) : null}

      {tache.statut === "EN_ATTENTE" ? (
        <Bouton
          variante="primaire"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "EN_COURS"}
          icone={<Undo2 aria-hidden="true" className="size-3.5" strokeWidth={1.75} />}
          onClick={() => void changer("EN_COURS")}
        >
          Reprendre
        </Bouton>
      ) : null}

      <BoutonIcone libelle="Modifier la tâche" disabled={occupee} onClick={() => onModifier(tache)}>
        <Pencil aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </BoutonIcone>

      <BoutonIcone
        libelle="Annuler la tâche"
        danger
        disabled={occupee}
        onClick={() => setConfirmation("annuler")}
      >
        <Ban aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </BoutonIcone>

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

interface ProprietesBoutonIcone {
  libelle: string;
  danger?: boolean;
  disabled?: boolean;
  chargement?: boolean;
  onClick: () => void;
  children: ReactNode;
}

/**
 * Icône de commande. Le `libelle` est le nom accessible du bouton : une icône
 * sans nom est une devinette, et une devinette dans une action destructrice
 * est une faute.
 */
function BoutonIcone({
  libelle,
  danger = false,
  disabled,
  chargement,
  onClick,
  children,
}: ProprietesBoutonIcone) {
  return (
    <Bouton
      variante="discret"
      taille="petit"
      disabled={disabled}
      chargement={chargement}
      onClick={onClick}
      aria-label={libelle}
      title={libelle}
      className={danger ? "hover:text-danger size-8 px-0" : "size-8 px-0"}
    >
      {children}
    </Bouton>
  );
}

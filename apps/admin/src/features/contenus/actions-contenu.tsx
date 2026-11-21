import { useState } from "react";

import { Bouton, ConfirmationAction } from "@/components/ui";
import { raisonRefusPublicationContenu } from "@/domaine/contenu";

import type { CapacitesContenus } from "./capacites";
import type { ActionsContenus } from "./use-contenus-ecran";
import type { Contenu } from "@/schemas/contenu";

/**
 * Actions d'une ligne de contenu (cahier §15.1).
 *
 * Deux principes, les mêmes que pour les sections :
 *
 * — Aucune action impossible n'est offerte. Ce qui n'est pas permis n'est pas
 *   rendu, et un contenu qui ne remplit pas les conditions de publication le
 *   dit par un bouton désactivé et son motif.
 * — Ce qui retire la page du site public se confirme. Publier s'exécute
 *   directement : la ligne montre déjà le titre et le rattachement de ce qui
 *   sera publié.
 */
export interface ActionsContenuProps {
  contenu: Contenu;
  capacites: CapacitesContenus;
  actions: ActionsContenus;
}

type ActionEnCours = "publier" | "depublier" | "archiver";

export function ActionsContenu({ contenu, capacites, actions }: ActionsContenuProps) {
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

  // Un contenu archivé n'a plus de statut éditorial : proposer un geste
  // laisserait croire qu'un retour en arrière tient dans un clic.
  if (contenu.statut === "ARCHIVE") {
    return <span className="text-encre-3">—</span>;
  }

  const publie = contenu.statut === "PUBLIE";
  const refus = raisonRefusPublicationContenu(contenu);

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
            onClick={() => void lancer("publier", () => actions.publier(contenu))}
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
          titre={`Dépublier « ${contenu.titre} » ?`}
          consequence="Le contenu repassera en brouillon : il ne sera plus publié. Les données sont conservées ; le republier le rendra de nouveau publiable."
          libelleConfirmer="Confirmer la dépublication"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("depublier", () => actions.depublier(contenu));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "archiver" ? (
        <ConfirmationAction
          titre={`Archiver « ${contenu.titre} » ?`}
          consequence="Le contenu quittera le site public et ne se publiera plus. Il reste consultable dans la liste en filtrant sur les archivés."
          libelleConfirmer="Confirmer l'archivage"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("archiver", () => actions.archiver(contenu));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}
    </div>
  );
}

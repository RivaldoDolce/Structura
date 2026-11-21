import { useState } from "react";

import { Bouton, ConfirmationAction } from "@/components/ui";
import { raisonRefusPublicationProjet } from "@/domaine/portfolio";

import type { CapacitesPortfolio } from "./capacites";
import type { ActionsProjets } from "./use-projets-ecran";
import type { ProjetPortfolio } from "@/schemas/portfolio";

/**
 * Actions d'une ligne de portfolio.
 *
 * Deux principes, les mêmes que pour les contenus :
 *
 * — Aucune action impossible n'est offerte. Un projet qui ne remplit pas les
 *   conditions de publication le dit par un bouton désactivé et son motif.
 * — Ce qui retire la fiche du statut publié se confirme. Publier s'exécute
 *   directement : la ligne montre déjà le titre, le lieu et la couverture de
 *   ce qui sera publié.
 */
export interface ActionsProjetProps {
  projet: ProjetPortfolio;
  capacites: CapacitesPortfolio;
  actions: ActionsProjets;
}

type ActionEnCours = "publier" | "depublier" | "archiver";

export function ActionsProjet({ projet, capacites, actions }: ActionsProjetProps) {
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

  // Un projet archivé n'a plus de statut éditorial : proposer un geste
  // laisserait croire qu'un retour en arrière tient dans un clic.
  if (projet.statut === "ARCHIVE") {
    return <span className="text-encre-3">—</span>;
  }

  const publie = projet.statut === "PUBLIE";
  const refus = raisonRefusPublicationProjet(projet);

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
            onClick={() => void lancer("publier", () => actions.publier(projet))}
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
          titre={`Dépublier « ${projet.titre} » ?`}
          consequence="Le projet repassera en brouillon : il ne sera plus publié. Les données sont conservées ; le republier le rendra de nouveau publiable."
          libelleConfirmer="Confirmer la dépublication"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("depublier", () => actions.depublier(projet));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "archiver" ? (
        <ConfirmationAction
          titre={`Archiver « ${projet.titre} » ?`}
          consequence="Le projet ne sera plus publiable et restera consultable dans la liste en filtrant sur les archivés. Aucune restauration n'est proposée dans cette version."
          libelleConfirmer="Confirmer l'archivage"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("archiver", () => actions.archiver(projet));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}
    </div>
  );
}

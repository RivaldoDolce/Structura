import { useState } from "react";

import { Bouton, ConfirmationAction } from "@/components/ui";
import { raisonRefusPublicationProduit } from "@/domaine/ebenisterie";

import type { CapacitesEbenisterie } from "./capacites";
import type { ActionsProduits } from "./use-produits-ecran";
import type { ProduitEbenisterie } from "@/schemas/ebenisterie";

/**
 * Actions d'une ligne du catalogue d'ébénisterie.
 *
 * Deux principes, les mêmes que pour les plans :
 *
 * — Aucune action impossible n'est offerte. Un produit qui ne remplit pas les
 *   conditions de publication le dit par un bouton désactivé et son motif.
 * — Ce qui retire le produit de la vente se confirme. Publier s'exécute
 *   directement : la ligne montre déjà la référence, l'essence et le prix de
 *   ce qui sera publié.
 */
export interface ActionsProduitProps {
  produit: ProduitEbenisterie;
  capacites: CapacitesEbenisterie;
  actions: ActionsProduits;
}

type ActionEnCours = "publier" | "depublier" | "archiver";

export function ActionsProduit({
  produit,
  capacites,
  actions,
}: ActionsProduitProps) {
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

  // Un produit archivé n'a plus de statut éditorial : proposer un geste
  // laisserait croire qu'un retour en arrière tient dans un clic.
  if (produit.statut === "ARCHIVE") {
    return <span className="text-encre-3">—</span>;
  }

  const publie = produit.statut === "PUBLIE";
  const refus = raisonRefusPublicationProduit(produit);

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
            onClick={() => void lancer("publier", () => actions.publier(produit))}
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
          titre={`Dépublier « ${produit.nom} » ?`}
          consequence="Le produit repassera en brouillon : il ne sera plus proposé au catalogue. Les données sont conservées ; le republier le rendra de nouveau publiable."
          libelleConfirmer="Confirmer la dépublication"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("depublier", () => actions.depublier(produit));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "archiver" ? (
        <ConfirmationAction
          titre={`Archiver « ${produit.nom} » ?`}
          consequence="Le produit ne sera plus publiable et restera consultable dans la liste en filtrant sur les archivés. Aucune restauration n'est proposée dans cette version."
          libelleConfirmer="Confirmer l'archivage"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("archiver", () => actions.archiver(produit));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}
    </div>
  );
}
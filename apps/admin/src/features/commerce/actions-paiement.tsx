import { useState } from "react";

import { Bouton, DialogueMotif } from "@/components/ui";
import { formatFcfa } from "@/lib/formatage";
import {
  raisonRefusEchecPaiement,
  raisonRefusReconciliation,
  raisonRefusRemboursement,
} from "@/domaine/commerce";

import type { CapacitesCommerce } from "./capacites";
import type { ActionsCommerce } from "./use-commerce-ecran";
import type { Commande, Paiement } from "@/schemas/commerce";

/**
 * Actions d’un paiement.
 *
 * Trois gestes seulement, chacun adossé à une preuve : réconcilier un
 * encaissement en attente, le déclarer en échec, ou rembourser un succès non
 * livré. Le domaine décide de la disponibilité ; l’écran ne propose jamais un
 * bouton que le dépôt refusera.
 */
export interface ActionsPaiementProps {
  paiement: Paiement;
  commande: Commande | null;
  paiements: readonly Paiement[];
  capacites: CapacitesCommerce;
  actions: ActionsCommerce;
}

type ActionEnCours = "reconcilier" | "declarerEchec" | "rembourser";
type Dialogue = "reconcilier" | "declarerEchec" | "rembourser";

export function ActionsPaiement({
  paiement,
  commande,
  paiements,
  capacites,
  actions,
}: ActionsPaiementProps) {
  const [enCours, setEnCours] = useState<ActionEnCours | null>(null);
  const [dialogue, setDialogue] = useState<Dialogue | null>(null);
  const occupee = enCours !== null;

  async function lancer(
    nom: ActionEnCours,
    action: () => Promise<void>
  ): Promise<void> {
    setEnCours(nom);
    try {
      await action();
    } finally {
      setEnCours(null);
    }
  }

  // Le domaine raisonne sur les paiements de **cette** commande : lui donner
  // la liste globale ferait croire que les encaissements des autres commandes
  // couvrent celle-ci.
  const paiementsCommande = paiements.filter(
    (candidat) => candidat.commandeId === paiement.commandeId
  );
  const peutReconcilier =
    capacites.reconcilierPaiements &&
    commande !== null &&
    raisonRefusReconciliation(commande, paiement, paiementsCommande) === null;
  const peutDeclarerEchec =
    capacites.reconcilierPaiements &&
    raisonRefusEchecPaiement(paiement) === null;
  const peutRembourser =
    capacites.rembourserPaiements &&
    commande !== null &&
    raisonRefusRemboursement(commande, paiement, paiementsCommande) === null;

  if (!peutReconcilier && !peutDeclarerEchec && !peutRembourser) {
    return <span className="text-encre-3">—</span>;
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {peutReconcilier ? (
        <Bouton
          variante="primaire"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "reconcilier"}
          onClick={() => setDialogue("reconcilier")}
        >
          Réconcilier
        </Bouton>
      ) : null}

      {peutDeclarerEchec ? (
        <Bouton
          variante="discret"
          taille="petit"
          disabled={occupee}
          onClick={() => setDialogue("declarerEchec")}
        >
          Échec
        </Bouton>
      ) : null}

      {peutRembourser ? (
        <Bouton
          variante="danger"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "rembourser"}
          onClick={() => setDialogue("rembourser")}
        >
          Rembourser
        </Bouton>
      ) : null}

      {dialogue === "reconcilier" ? (
        <DialogueMotif
          titre="Réconcilier ce paiement ?"
          consequence={`Le paiement « ${paiement.referenceCinetpay ?? paiement.id} » passera en succès. Le montant encaissé de la commande sera recalculé depuis les paiements.`}
          libelleConfirmer="Confirmer la réconciliation"
          libelleMotif="Référence de la vérification"
          indication="Indiquez où et quand l’encaissement a été vérifié."
          onConfirmer={(motif) => {
            setDialogue(null);
            void lancer("reconcilier", () => actions.reconcilier(paiement, motif));
          }}
          onFermer={() => setDialogue(null)}
        />
      ) : null}

      {dialogue === "declarerEchec" ? (
        <DialogueMotif
          titre="Déclarer ce paiement en échec ?"
          consequence="Le paiement sera clos en échec. La commande conservera son montant encaissé actuel."
          libelleConfirmer="Confirmer l’échec"
          libelleMotif="Motif de l’échec"
          ton="danger"
          onConfirmer={(motif) => {
            setDialogue(null);
            void lancer("declarerEchec", () =>
              actions.declarerEchec(paiement, motif)
            );
          }}
          onFermer={() => setDialogue(null)}
        />
      ) : null}

      {dialogue === "rembourser" ? (
        <DialogueMotif
          titre="Rembourser ce paiement ?"
          consequence={`Le paiement de ${formatFcfa(
            paiement.montantFcfa
          )} sera remboursé et la commande passera en « Remboursée ». Cette opération est définitive.`}
          libelleConfirmer="Confirmer le remboursement"
          libelleMotif="Motif du remboursement"
          indication="Ce motif restera attaché à l’opération dans l’audit."
          ton="danger"
          onConfirmer={(motif) => {
            setDialogue(null);
            void lancer("rembourser", () => actions.rembourser(paiement, motif));
          }}
          onFermer={() => setDialogue(null)}
        />
      ) : null}
    </div>
  );
}

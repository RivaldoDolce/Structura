import { useState } from "react";

import { Bouton, ConfirmationAction, DialogueMotif } from "@/components/ui";
import { formatFcfa } from "@/lib/formatage";

import type { CapacitesCommerce } from "./capacites";
import type { ActionsCommerce } from "./use-commerce-ecran";
import type { Commande } from "@/schemas/commerce";

/**
 * Actions d’une commande.
 *
 * Le statut décide des gestes proposés, jamais l’inverse : une commande livrée
 * ou remboursée n’affiche aucun bouton. L’annulation exige un motif, parce
 * qu’elle ferme une vente ; la livraison se confirme en rappelant la référence.
 * Le remboursement n’apparaît pas ici : il appartient au paiement qui porte la
 * preuve et le montant réellement encaissé.
 */
export interface ActionsCommandeProps {
  commande: Commande;
  capacites: CapacitesCommerce;
  actions: ActionsCommerce;
}

type ActionEnCours = "marquerPayee" | "livrer" | "annuler";
type Confirmation = "marquerPayee" | "livrer" | "annuler";

export function ActionsCommande({
  commande,
  capacites,
  actions,
}: ActionsCommandeProps) {
  const [enCours, setEnCours] = useState<ActionEnCours | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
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

  if (!capacites.gererCommandes) {
    return <span className="text-encre-3">—</span>;
  }

  if (commande.statut !== "EN_ATTENTE" && commande.statut !== "PAYE") {
    return <span className="text-encre-3">—</span>;
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {commande.statut === "EN_ATTENTE" ? (
        <>
          {commande.montantPayeFcfa >= commande.montantTotalFcfa ? (
            <Bouton
              variante="primaire"
              taille="petit"
              disabled={occupee}
              chargement={enCours === "marquerPayee"}
              onClick={() => setConfirmation("marquerPayee")}
            >
              Marquer payée
            </Bouton>
          ) : null}
          <Bouton
            variante="discret"
            taille="petit"
            disabled={occupee}
            onClick={() => setConfirmation("annuler")}
          >
            Annuler
          </Bouton>
        </>
      ) : null}

      {commande.statut === "PAYE" ? (
        <Bouton
          variante="primaire"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "livrer"}
          onClick={() => setConfirmation("livrer")}
        >
          Livrer
        </Bouton>
      ) : null}

      {confirmation === "marquerPayee" ? (
        <ConfirmationAction
          titre={`Marquer « ${commande.reference} » payée ?`}
          consequence={`Le montant encaissé (${formatFcfa(
            commande.montantPayeFcfa
          )}) couvre le total. La commande pourra ensuite être livrée.`}
          libelleConfirmer="Confirmer le paiement"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("marquerPayee", () => actions.marquerPayee(commande));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "livrer" ? (
        <ConfirmationAction
          titre={`Livrer la commande « ${commande.reference} » ?`}
          consequence="La commande sera marquée comme livrée. Cette décision est définitive : un remboursement ne sera plus proposé."
          libelleConfirmer="Confirmer la livraison"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("livrer", () => actions.livrer(commande));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "annuler" ? (
        <DialogueMotif
          titre={`Annuler la commande « ${commande.reference} » ?`}
          consequence="La commande sera close sans encaissement. Le motif est conservé dans le journal d’audit."
          libelleConfirmer="Confirmer l’annulation"
          libelleMotif="Motif de l’annulation"
          ton="danger"
          onConfirmer={(motif) => {
            setConfirmation(null);
            void lancer("annuler", () => actions.annuler(commande, motif));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}
    </div>
  );
}

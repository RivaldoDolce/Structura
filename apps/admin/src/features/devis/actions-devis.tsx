import { useState } from "react";

import { Bouton, ConfirmationAction } from "@/components/ui";
import { raisonRefusTransitionDevis } from "@/domaine/devis";
import { formatDate, formatFcfa } from "@/lib/formatage";

import type { CapacitesDevis } from "./capacites";
import type { ActionsDevis } from "./use-devis-ecran";
import type { Devis } from "@/schemas/devis";

/**
 * Actions d'une ligne de devis.
 *
 * Chaque geste correspond exactement à une transition autorisée : on ne
 * propose jamais un bouton que le domaine refusera. Les décisions qui ferment
 * le devis — accepter, refuser, marquer expiré — se confirment ; qualifier et
 * démarrer s'exécutent directement, la ligne montrant déjà de quel devis il
 * s'agit.
 */
export interface ActionsDevisProps {
  devis: Devis;
  capacites: CapacitesDevis;
  actions: ActionsDevis;
}

type ActionEnCours =
  | "qualifier"
  | "remettreEnRecu"
  | "commencer"
  | "accepter"
  | "refuser"
  | "expirer";

type Confirmation = "remettreEnRecu" | "accepter" | "refuser" | "expirer";

export function ActionsDevis({
  devis,
  capacites,
  actions,
}: ActionsDevisProps) {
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

  if (!capacites.gererStatut) {
    return <span className="text-encre-3">—</span>;
  }

  const clos = ["ACCEPTE", "REFUSE", "EXPIRE"].includes(devis.statut);
  if (clos) {
    return <span className="text-encre-3">—</span>;
  }

  const echeancePassee =
    devis.expiration !== null &&
    devis.expiration < new Date().toISOString().slice(0, 10);

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {devis.statut === "RECU" ? (
        <Bouton
          variante="primaire"
          taille="petit"
          disabled={occupee}
          chargement={enCours === "qualifier"}
          onClick={() => void lancer("qualifier", () => actions.qualifier(devis))}
        >
          Qualifier
        </Bouton>
      ) : null}

      {devis.statut === "QUALIFIE" ? (
        <>
          <Bouton
            variante="primaire"
            taille="petit"
            disabled={occupee}
            chargement={enCours === "commencer"}
            onClick={() => void lancer("commencer", () => actions.commencer(devis))}
          >
            Démarrer
          </Bouton>
          <Bouton
            variante="discret"
            taille="petit"
            disabled={occupee}
            onClick={() => setConfirmation("remettreEnRecu")}
          >
            Reçu
          </Bouton>
        </>
      ) : null}

      {devis.statut === "EN_COURS" ? (
        <Bouton
          variante="primaire"
          taille="petit"
          disabled={occupee || raisonRefusTransitionDevis(devis.statut, "ACCEPTE") !== null}
          chargement={enCours === "accepter"}
          onClick={() => setConfirmation("accepter")}
        >
          Accepter
        </Bouton>
      ) : null}

      {echeancePassee ? (
        <Bouton
          variante="discret"
          taille="petit"
          disabled={occupee}
          onClick={() => setConfirmation("expirer")}
        >
          Expiré
        </Bouton>
      ) : null}

      <Bouton
        variante="discret"
        taille="petit"
        disabled={occupee}
        chargement={enCours === "refuser"}
        onClick={() => setConfirmation("refuser")}
      >
        Refuser
      </Bouton>

      {confirmation === "remettreEnRecu" ? (
        <ConfirmationAction
          titre={`Remettre « ${devis.reference} » en reçu ?`}
          consequence="Le devis repassera au début du parcours commercial. Les données sont conservées."
          libelleConfirmer="Confirmer"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("remettreEnRecu", () => actions.remettreEnRecu(devis));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "accepter" ? (
        <ConfirmationAction
          titre={`Accepter le devis « ${devis.reference} » ?`}
          consequence={
            devis.montantFinal === null
              ? `Le devis sera accepté au montant estimé de ${formatFcfa(devis.montantEstime)} comme référence contractuelle. Cette décision est définitive.`
              : "Le montant final négocié devient la référence contractuelle. Cette décision est définitive."
          }
          libelleConfirmer="Confirmer l'acceptation"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("accepter", () => actions.accepter(devis));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "refuser" ? (
        <ConfirmationAction
          titre={`Refuser le devis « ${devis.reference} » ?`}
          consequence="Le devis sera clos et ne pourra plus être modifié. Il restera consultable dans la liste."
          libelleConfirmer="Confirmer le refus"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("refuser", () => actions.refuser(devis));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}

      {confirmation === "expirer" ? (
        <ConfirmationAction
          titre={`Marquer le devis « ${devis.reference} » comme expiré ?`}
          consequence={`L'échéance du ${formatDate(devis.expiration)} est passée. Le devis sera clos et ne se modifiera plus.`}
          libelleConfirmer="Confirmer l'expiration"
          ton="danger"
          onConfirmer={() => {
            setConfirmation(null);
            void lancer("expirer", () => actions.expirer(devis));
          }}
          onFermer={() => setConfirmation(null)}
        />
      ) : null}
    </div>
  );
}

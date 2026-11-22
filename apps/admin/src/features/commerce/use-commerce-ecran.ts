import { useState } from "react";

import { trierCommandes, trierPaiements } from "@/domaine/commerce";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import { capacitesCommerce } from "./capacites";

import type { CapacitesCommerce } from "./capacites";
import type { RoleKey } from "@contracts/roles";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Commande, Paiement } from "@/schemas/commerce";

/** Écran qui consomme le hook : la permission d’entrée diffère. */
export type AccesCommerce = "commandes" | "paiements";

/**
 * État des écrans Commerce : lecture des deux listes et transitions.
 *
 * Les commandes et les paiements sont chargés ensemble parce qu’un
 * remboursement a besoin des deux : le statut de la commande dit si le
 * remboursement est autorisé, le paiement porte la preuve. Aucune mutation
 * optimiste : l’écran ne montre que ce que le dépôt a réellement accepté.
 */
export interface DonneesCommerce {
  commandes: Commande[];
  paiements: Paiement[];
}

export interface ActionsCommerce {
  marquerPayee: (commande: Commande) => Promise<void>;
  livrer: (commande: Commande) => Promise<void>;
  annuler: (commande: Commande, motif: string) => Promise<void>;
  reconcilier: (paiement: Paiement, motif: string) => Promise<void>;
  declarerEchec: (paiement: Paiement, motif: string) => Promise<void>;
  rembourser: (paiement: Paiement, motif: string) => Promise<void>;
}

interface EtatEcranCommerce {
  etat: EtatRessource<DonneesCommerce>;
  commandes: Commande[];
  paiements: Paiement[];
  capacites: CapacitesCommerce;
  annonce: string | null;
  recharger: () => void;
  actions: ActionsCommerce;
}

const MESSAGES = {
  marquerPayee: (reference: string) => `« ${reference} » est marquée payée.`,
  livrer: (reference: string) => `« ${reference} » est livrée.`,
  annuler: (reference: string) => `« ${reference} » est annulée.`,
  reconcilier: (reference: string) => `Le paiement « ${reference} » est réconcilié.`,
  declarerEchec: (reference: string) => `Le paiement « ${reference} » est déclaré en échec.`,
  rembourser: (reference: string) => `Le paiement « ${reference} » est remboursé.`,
} as const;

interface Retouche {
  lecture: number;
  commandes: Commande[];
  paiements: Paiement[];
}

export function useCommerceEcran(
  depot: AdminRepository,
  role: RoleKey,
  acces: AccesCommerce
): EtatEcranCommerce {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const capacites = capacitesCommerce(role);
  const autorise =
    acces === "commandes" ? capacites.lireCommandes : capacites.lirePaiements;

  const etat = useRessource(
    () =>
      autorise
        ? Promise.all([
            capacites.lireCommandes ? depot.listCommandes() : Promise.resolve([]),
            capacites.lirePaiements ? depot.listPaiements() : Promise.resolve([]),
          ]).then(([commandes, paiements]) => ({ commandes, paiements }))
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              acces === "commandes"
                ? "Ce rôle n’a pas le droit de lire les commandes."
                : "Ce rôle n’a pas le droit de lire les paiements."
            )
          ),
    [
      depot,
      tentative,
      autorise,
      acces,
      capacites.lireCommandes,
      capacites.lirePaiements,
    ]
  );

  const retoucheCourante =
    retouche && retouche.lecture === tentative ? retouche : null;
  const donnees = etat.statut === "succes" ? etat.donnees : null;
  const commandes =
    donnees === null ? [] : (retoucheCourante?.commandes ?? donnees.commandes);
  const paiements =
    donnees === null ? [] : (retoucheCourante?.paiements ?? donnees.paiements);

  function base(): Retouche {
    return {
      lecture: tentative,
      commandes: retoucheCourante?.commandes ?? donnees?.commandes ?? [],
      paiements: retoucheCourante?.paiements ?? donnees?.paiements ?? [],
    };
  }

  function ecrire(
    succes: string,
    mutation: (depart: Retouche) => Promise<Retouche>
  ): Promise<void> {
    return mutation(base()).then(
      (suivante) => {
        setRetouche(suivante);
        setAnnonce(succes);
      },
      (cause: unknown) => {
        setAnnonce(messageRefusAction(normaliserErreur(cause)));
      }
    );
  }

  function remplacerCommande(depart: Retouche, commande: Commande): Retouche {
    return {
      ...depart,
      commandes: trierCommandes(
        depart.commandes.map((candidat) =>
          candidat.id === commande.id ? commande : candidat
        )
      ),
    };
  }

  function remplacerPaiement(
    depart: Retouche,
    commande: Commande,
    paiement: Paiement
  ): Retouche {
    return {
      ...remplacerCommande(depart, commande),
      paiements: trierPaiements(
        depart.paiements.map((candidat) =>
          candidat.id === paiement.id ? paiement : candidat
        )
      ),
    };
  }

  return {
    etat,
    commandes,
    paiements,
    capacites,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      marquerPayee: (commande) =>
        ecrire(MESSAGES.marquerPayee(commande.reference), async (depart) => {
          const changee = await depot.marquerCommandePayee(commande.id);
          return remplacerCommande(depart, changee);
        }),
      livrer: (commande) =>
        ecrire(MESSAGES.livrer(commande.reference), async (depart) => {
          const changee = await depot.marquerCommandeLivree(commande.id);
          return remplacerCommande(depart, changee);
        }),
      annuler: (commande, motif) =>
        ecrire(MESSAGES.annuler(commande.reference), async (depart) => {
          const changee = await depot.annulerCommande(commande.id, { motif });
          return remplacerCommande(depart, changee);
        }),
      reconcilier: (paiement, motif) =>
        ecrire(
          MESSAGES.reconcilier(paiement.referenceCinetpay ?? paiement.id),
          async (depart) => {
            const resultat = await depot.reconcilierPaiement(paiement.id, {
              motif,
            });
            return remplacerPaiement(depart, resultat.commande, resultat.paiement);
          }
        ),
      declarerEchec: (paiement, motif) =>
        ecrire(
          MESSAGES.declarerEchec(paiement.referenceCinetpay ?? paiement.id),
          async (depart) => {
            const resultat = await depot.declarerPaiementEchoue(paiement.id, {
              motif,
            });
            return remplacerPaiement(depart, resultat.commande, resultat.paiement);
          }
        ),
      rembourser: (paiement, motif) =>
        ecrire(
          MESSAGES.rembourser(paiement.referenceCinetpay ?? paiement.id),
          async (depart) => {
            const resultat = await depot.rembourserPaiement(paiement.id, {
              motif,
            });
            return remplacerPaiement(depart, resultat.commande, resultat.paiement);
          }
        ),
    },
  };
}

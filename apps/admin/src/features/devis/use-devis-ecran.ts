import { useState } from "react";

import { trierDevis } from "@/domaine/devis";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import { capacitesDevis } from "./capacites";

import type { CapacitesDevis } from "./capacites";
import type { RoleKey } from "@contracts/roles";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Devis } from "@/schemas/devis";

/**
 * État de l'écran Devis : la lecture et les transitions qui la suivent.
 *
 * Aucune mutation optimiste. Un statut n'est affiché qu'après la réponse du
 * service, et un refus laisse la liste intacte tout en expliquant pourquoi.
 * La réponse remplace la ligne concernée : recharger toute la table pour un
 * changement de statut ferait clignoter la file commerciale.
 */
export interface DonneesDevis {
  devis: Devis[];
}

export interface ActionsDevis {
  qualifier: (devis: Devis) => Promise<void>;
  remettreEnRecu: (devis: Devis) => Promise<void>;
  commencer: (devis: Devis) => Promise<void>;
  accepter: (devis: Devis) => Promise<void>;
  refuser: (devis: Devis) => Promise<void>;
  expirer: (devis: Devis) => Promise<void>;
}

interface EtatEcranDevis {
  etat: EtatRessource<DonneesDevis>;
  devis: Devis[];
  capacites: CapacitesDevis;
  annonce: string | null;
  recharger: () => void;
  actions: ActionsDevis;
}

const MESSAGES = {
  qualifier: (reference: string) => `« ${reference} » est qualifié.`,
  remettreEnRecu: (reference: string) => `« ${reference} » est repassé en reçu.`,
  commencer: (reference: string) => `« ${reference} » est en cours de traitement.`,
  accepter: (reference: string) => `« ${reference} » est accepté.`,
  refuser: (reference: string) => `« ${reference} » est refusé.`,
  expirer: (reference: string) => `« ${reference} » est marqué comme expiré.`,
} as const;

interface Retouche {
  lecture: number;
  donnees: Devis[];
}

export function useDevisEcran(
  depot: AdminRepository,
  role: RoleKey
): EtatEcranDevis {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const capacites = capacitesDevis(role);
  const autorise = capacites.lire;

  const etat = useRessource(
    () =>
      autorise
        ? depot.listDevis().then((devis) => ({ devis }))
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de lire les devis."
            )
          ),
    [depot, tentative, autorise]
  );

  const retoucheCourante =
    retouche && retouche.lecture === tentative ? retouche : null;
  const donnees = etat.statut === "succes" ? etat.donnees : null;
  const devis = donnees === null ? [] : (retoucheCourante?.donnees ?? donnees.devis);

  function base(): Devis[] {
    return retoucheCourante?.donnees ?? (donnees?.devis ?? []);
  }

  async function executer(
    succes: string,
    action: () => Promise<Devis>
  ): Promise<void> {
    try {
      const reponse = await action();
      setRetouche((precedente) => {
        const depart =
          precedente && precedente.lecture === tentative
            ? precedente.donnees
            : base();
        return {
          lecture: tentative,
          donnees: trierDevis(remplacerDevis(depart, reponse)),
        };
      });
      setAnnonce(succes);
    } catch (cause) {
      setAnnonce(messageRefusAction(normaliserErreur(cause)));
    }
  }

  return {
    etat,
    devis,
    capacites,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      qualifier: (fiche) =>
        executer(MESSAGES.qualifier(fiche.reference), () =>
          depot.qualifierDevis(fiche.id)
        ),
      remettreEnRecu: (fiche) =>
        executer(MESSAGES.remettreEnRecu(fiche.reference), () =>
          depot.remettreDevisEnRecu(fiche.id)
        ),
      commencer: (fiche) =>
        executer(MESSAGES.commencer(fiche.reference), () =>
          depot.commencerDevis(fiche.id)
        ),
      accepter: (fiche) =>
        executer(MESSAGES.accepter(fiche.reference), () =>
          depot.accepterDevis(fiche.id)
        ),
      refuser: (fiche) =>
        executer(MESSAGES.refuser(fiche.reference), () =>
          depot.refuserDevis(fiche.id)
        ),
      expirer: (fiche) =>
        executer(MESSAGES.expirer(fiche.reference), () =>
          depot.expirerDevis(fiche.id)
        ),
    },
  };
}

function remplacerDevis(devis: readonly Devis[], fiche: Devis): Devis[] {
  return devis.map((candidat) => (candidat.id === fiche.id ? fiche : candidat));
}

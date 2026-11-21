import { useState } from "react";

import { trierLeads } from "@/domaine/leads";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import { capacitesLeads } from "./capacites";

import type { CapacitesLeads } from "./capacites";
import type { RoleKey } from "@contracts/roles";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Lead } from "@/schemas/leads";

/**
 * État de la file de travail : la lecture et les transitions qui la suivent.
 *
 * Aucune mutation optimiste. La ligne ne dit « qualifié » que lorsque le
 * service l'a dit, et un refus laisse la table intacte tout en expliquant
 * pourquoi. La réponse du service remplace la ligne concernée : recharger toute
 * la table pour un changement de statut ferait clignoter la file.
 */
export interface DonneesLeads {
  leads: Lead[];
}

export interface ActionsLeads {
  qualifier: (lead: Lead) => Promise<void>;
  depublier: (lead: Lead) => Promise<void>;
  convertir: (lead: Lead) => Promise<void>;
  perdre: (lead: Lead) => Promise<void>;
}

interface EtatEcranLeads {
  etat: EtatRessource<DonneesLeads>;
  leads: Lead[];
  capacites: CapacitesLeads;
  annonce: string | null;
  recharger: () => void;
  actions: ActionsLeads;
}

const MESSAGES = {
  qualifier: (nom: string) => `« ${nom} » est qualifié.`,
  depublier: (nom: string) => `« ${nom} » est repassé en nouveau.`,
  convertir: (nom: string) => `« ${nom} » est converti.`,
  perdre: (nom: string) => `« ${nom} » est marqué comme perdu.`,
} as const;

interface Retouche {
  lecture: number;
  donnees: Lead[];
}

export function useLeadsEcran(
  depot: AdminRepository,
  role: RoleKey
): EtatEcranLeads {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const capacites = capacitesLeads(role);
  const autorise = capacites.lire;

  const etat = useRessource(
    () =>
      autorise
        ? depot
            .listLeads()
            .then((leads) => ({ leads }))
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de lire les leads."
            )
          ),
    [depot, tentative, autorise]
  );

  const retoucheCourante =
    retouche && retouche.lecture === tentative ? retouche : null;
  const donnees = etat.statut === "succes" ? etat.donnees : null;
  const leads = donnees === null ? [] : (retoucheCourante?.donnees ?? donnees.leads);

  function base(): Lead[] {
    return retoucheCourante?.donnees ?? (donnees?.leads ?? []);
  }

  async function executer(
    succes: string,
    action: () => Promise<Lead>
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
          donnees: trierLeads(remplacerLead(depart, reponse)),
        };
      });
      setAnnonce(succes);
    } catch (cause) {
      setAnnonce(messageRefusAction(normaliserErreur(cause)));
    }
  }

  return {
    etat,
    leads,
    capacites,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      qualifier: (lead) =>
        executer(MESSAGES.qualifier(lead.nom), () =>
          depot.qualifierLead(lead.id)
        ),
      depublier: (lead) =>
        executer(MESSAGES.depublier(lead.nom), () =>
          depot.depublierLead(lead.id)
        ),
      convertir: (lead) =>
        executer(MESSAGES.convertir(lead.nom), () =>
          depot.convertirLead(lead.id)
        ),
      perdre: (lead) =>
        executer(MESSAGES.perdre(lead.nom), () =>
          depot.perdreLead(lead.id)
        ),
    },
  };
}

function remplacerLead(leads: readonly Lead[], lead: Lead): Lead[] {
  return leads.map((candidat) => (candidat.id === lead.id ? lead : candidat));
}

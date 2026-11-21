import { useState } from "react";

import { trierBiens } from "@/domaine/immobilier";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import { capacitesImmobilier } from "./capacites";

import type { CapacitesImmobilier } from "./capacites";
import type { RoleKey } from "@contracts/roles";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { MediaAsset } from "@/schemas/media";
import type { BienImmobilier } from "@/schemas/immobilier";

export interface DonneesBiens {
  biens: BienImmobilier[];
  medias: MediaAsset[];
}

export interface ActionsBiens {
  publier: (bien: BienImmobilier) => Promise<void>;
  depublier: (bien: BienImmobilier) => Promise<void>;
  archiver: (bien: BienImmobilier) => Promise<void>;
}

interface EtatEcranBiens {
  etat: EtatRessource<DonneesBiens>;
  biens: BienImmobilier[];
  capacites: CapacitesImmobilier;
  annonce: string | null;
  recharger: () => void;
  actions: ActionsBiens;
}

const MESSAGES = {
  publier: (titre: string) => `« ${titre} » est publié.`,
  depublier: (titre: string) =>
    `« ${titre} » est repassé en brouillon : il n'est plus publié.`,
  archiver: (titre: string) =>
    `« ${titre} » est archivé : il reste consultable, il n'est plus publiable.`,
} as const;

interface Retouche {
  lecture: number;
  donnees: BienImmobilier[];
}

export function useBiensEcran(
  depot: AdminRepository,
  role: RoleKey
): EtatEcranBiens {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const capacites = capacitesImmobilier(role);
  const autorise = capacites.lire;

  const etat = useRessource(
    () =>
      autorise
        ? Promise.all([
            depot.listBiensImmobilier(),
            capacites.lireMedias ? depot.listMedias() : Promise.resolve([]),
          ]).then(([biens, medias]) => ({ biens, medias }))
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de lire les biens immobiliers."
            )
          ),
    [depot, tentative, autorise, capacites.lireMedias]
  );

  const retoucheCourante = retouche && retouche.lecture === tentative ? retouche : null;
  const donnees = etat.statut === "succes" ? etat.donnees : null;
  const biens = donnees === null ? [] : (retoucheCourante?.donnees ?? donnees.biens);

  function base(): BienImmobilier[] {
    return retoucheCourante?.donnees ?? (donnees?.biens ?? []);
  }

  async function executer(
    succes: string,
    action: () => Promise<BienImmobilier>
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
          donnees: trierBiens(remplacerBien(depart, reponse)),
        };
      });
      setAnnonce(succes);
    } catch (cause) {
      setAnnonce(messageRefusAction(normaliserErreur(cause)));
    }
  }

  return {
    etat,
    biens,
    capacites,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      publier: (bien) =>
        executer(MESSAGES.publier(bien.titre), () =>
          depot.publishBienImmobilier(bien.id)
        ),
      depublier: (bien) =>
        executer(MESSAGES.depublier(bien.titre), () =>
          depot.unpublishBienImmobilier(bien.id)
        ),
      archiver: (bien) =>
        executer(MESSAGES.archiver(bien.titre), () =>
          depot.archiveBienImmobilier(bien.id)
        ),
    },
  };
}

function remplacerBien(
  biens: readonly BienImmobilier[],
  bien: BienImmobilier
): BienImmobilier[] {
  return biens.map((candidat) => (candidat.id === bien.id ? bien : candidat));
}

import { useState } from "react";

import { trierTaches } from "@/domaine/chantiers";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import { ErreurRepository, normaliserErreur } from "@/repositories/erreur-repository";

import { capacitesChantiers } from "./capacites";

import type { CapacitesChantiers } from "./capacites";
import type { RoleKey } from "@contracts/roles";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type {
  DossierChantier,
  SaisieDepense,
  SaisieJournal,
  SaisieTache,
  StatutTache,
  Tache,
} from "@/schemas/chantier";

/** Actions opérationnelles d’un dossier de chantier. */
export interface ActionsDossierChantier {
  avancerPhase: () => Promise<void>;
  reculerPhase: () => Promise<void>;
  mettreAJourAvancement: (pourcentage: number) => Promise<void>;
  creerTache: (saisie: SaisieTache) => Promise<void>;
  modifierTache: (tache: Tache, saisie: SaisieTache) => Promise<void>;
  changerStatutTache: (tache: Tache, statut: StatutTache) => Promise<void>;
  ajouterEntreeJournal: (saisie: SaisieJournal) => Promise<void>;
  ajouterDepense: (saisie: SaisieDepense) => Promise<void>;
}

export interface EtatDossierChantier {
  etat: EtatRessource<DossierChantier>;
  dossier: DossierChantier | null;
  capacites: CapacitesChantiers;
  annonce: string | null;
  recharger: () => void;
  actions: ActionsDossierChantier;
}

interface Retouche {
  lecture: number;
  dossier: DossierChantier;
}

/**
 * État d’un dossier de chantier : lecture et mutations opérationnelles.
 *
 * Les mutations de dossier — phase, avancement, journal, dépense — remplacent
 * le dossier complet renvoyé par le service. Les mutations de tâche ne
 * remplacent que la ligne concernée, triée à sa place : recharger tout le
 * dossier pour un changement de statut ferait clignoter le planning.
 */
export function useDossierChantier(
  depot: AdminRepository,
  role: RoleKey,
  chantierId: string
): EtatDossierChantier {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const capacites = capacitesChantiers(role);

  const etat = useRessource(
    () =>
      capacites.lire
        ? depot.getDossierChantier(chantierId)
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n’a pas le droit de lire les chantiers."
            )
          ),
    [depot, chantierId, tentative, capacites.lire]
  );

  const retoucheCourante =
    retouche && retouche.lecture === tentative ? retouche : null;
  const dossier =
    etat.statut === "succes"
      ? (retoucheCourante?.dossier ?? etat.donnees)
      : null;

  /** Applique une transformation au dossier le plus récent connu. */
  function transformerDossier(
    transformation: (dossier: DossierChantier) => DossierChantier
  ): void {
    setRetouche((precedente) => {
      const depart =
        precedente && precedente.lecture === tentative
          ? precedente.dossier
          : etat.statut === "succes"
            ? etat.donnees
            : null;

      if (depart === null) {
        return precedente;
      }

      return {
        lecture: tentative,
        dossier: transformation(depart),
      };
    });
  }

  function ecrireDossier(
    succes: string,
    action: () => Promise<DossierChantier>
  ): Promise<void> {
    return action().then(
      (suivant) => {
        setRetouche({ lecture: tentative, dossier: suivant });
        setAnnonce(succes);
      },
      (cause: unknown) => {
        setAnnonce(messageRefusAction(normaliserErreur(cause)));
      }
    );
  }

  function ecrireTache(
    succes: string,
    action: () => Promise<Tache>
  ): Promise<void> {
    return action().then(
      (tache) => {
        transformerDossier((dossier) => ({
          ...dossier,
          taches: trierTaches(
            dossier.taches.map((candidat) =>
              candidat.id === tache.id ? tache : candidat
            )
          ),
        }));
        setAnnonce(succes);
      },
      (cause: unknown) => {
        setAnnonce(messageRefusAction(normaliserErreur(cause)));
      }
    );
  }

  return {
    etat,
    dossier,
    capacites,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      avancerPhase: () =>
        ecrireDossier("La phase du chantier est mise à jour.", () =>
          depot.avancerPhaseChantier(chantierId)
        ),
      reculerPhase: () =>
        ecrireDossier("La phase du chantier est corrigée.", () =>
          depot.reculerPhaseChantier(chantierId)
        ),
      mettreAJourAvancement: (pourcentage) =>
        ecrireDossier("L’avancement du chantier est mis à jour.", () =>
          depot.mettreAJourAvancementChantier(chantierId, { pourcentage })
        ),
      creerTache: (saisie) =>
        depot.creerTache(chantierId, saisie).then(
          (tache) => {
            transformerDossier((dossier) => ({
              ...dossier,
              taches: trierTaches([...dossier.taches, tache]),
            }));
            setAnnonce("La tâche est créée.");
          },
          (cause: unknown) => {
            setAnnonce(messageRefusAction(normaliserErreur(cause)));
          }
        ),
      modifierTache: (tache, saisie) =>
        ecrireTache("La tâche est mise à jour.", () =>
          depot.modifierTache(chantierId, tache.id, saisie)
        ),
      changerStatutTache: (tache, statut) =>
        ecrireTache("Le statut de la tâche est mis à jour.", () =>
          depot.changerStatutTache(chantierId, tache.id, statut)
        ),
      ajouterEntreeJournal: (saisie) =>
        ecrireDossier("L’entrée est ajoutée au journal.", () =>
          depot.ajouterEntreeJournal(chantierId, saisie)
        ),
      ajouterDepense: (saisie) =>
        ecrireDossier("La dépense est ajoutée au chantier.", () =>
          depot.ajouterDepenseChantier(chantierId, saisie)
        ),
    },
  };
}

import { useState } from "react";

import { ROLES } from "@contracts/roles";

import { nomComplet } from "@/domaine/utilisateurs";
import { useRessource } from "@/hooks/use-ressource";
import { messageRefusAction } from "@/lib/message-erreur";
import {
  ErreurRepository,
  normaliserErreur,
} from "@/repositories/erreur-repository";

import { capacitesUtilisateurs } from "./capacites";

import type { CapacitesUtilisateurs } from "./capacites";
import type { ActeurUtilisateurs } from "@/domaine/utilisateurs";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type {
  SaisieIdentiteUtilisateur,
  UtilisateurGestion,
} from "@/schemas/utilisateurs";
import type { RoleKey } from "@contracts/roles";

export interface ActionsUtilisateurDetail {
  modifierIdentite: (
    saisie: SaisieIdentiteUtilisateur
  ) => Promise<UtilisateurGestion | null>;
  changerRole: (role: RoleKey) => Promise<UtilisateurGestion | null>;
  revoquer: () => Promise<UtilisateurGestion | null>;
  reactiver: () => Promise<UtilisateurGestion | null>;
}

export interface EtatUtilisateurDetail {
  etat: EtatRessource<UtilisateurGestion | null>;
  utilisateur: UtilisateurGestion | null;
  capacites: CapacitesUtilisateurs;
  annonce: string | null;
  recharger: () => void;
  actions: ActionsUtilisateurDetail;
}

interface Retouche {
  lecture: number;
  utilisateur: UtilisateurGestion;
}

/**
 * Fiche d'un compte : lecture puis mutations, sans recharger l'annuaire.
 *
 * Le service renvoie la ligne écrite ; elle remplace la précédente. Un refus
 * laisse la fiche intacte et se contente d'annoncer le motif. La fiche est
 * lue dans la liste parce que l'annuaire est la seule source de vérité du
 * module : une seconde route de lecture pourrait diverger.
 */
export function useUtilisateurDetail(
  depot: AdminRepository,
  acteur: ActeurUtilisateurs,
  id: string
): EtatUtilisateurDetail {
  const [tentative, setTentative] = useState(0);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [retouche, setRetouche] = useState<Retouche | null>(null);

  const capacites = capacitesUtilisateurs(acteur);

  const etat = useRessource(
    () =>
      capacites.lire
        ? depot
            .listUtilisateurs()
            .then((utilisateurs) =>
              utilisateurs.find((candidat) => candidat.id === id) ?? null
            )
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n'a pas le droit de consulter l'annuaire."
            )
          ),
    [depot, id, tentative, capacites.lire]
  );

  const retoucheCourante =
    retouche !== null && retouche.lecture === tentative ? retouche.utilisateur : null;
  const utilisateur =
    retoucheCourante ??
    (etat.statut === "succes" ? etat.donnees : null);
  const sujet = utilisateur === null ? "ce compte" : nomComplet(utilisateur);

  async function executer(
    succes: string,
    action: () => Promise<UtilisateurGestion>
  ): Promise<UtilisateurGestion | null> {
    try {
      const suivant = await action();
      setRetouche({ lecture: tentative, utilisateur: suivant });
      setAnnonce(succes);
      return suivant;
    } catch (cause) {
      setAnnonce(messageRefusAction(normaliserErreur(cause)));
      return null;
    }
  }

  return {
    etat,
    utilisateur,
    capacites,
    annonce,
    recharger: () => {
      setAnnonce(null);
      setTentative((compteur) => compteur + 1);
    },
    actions: {
      modifierIdentite: (saisie) =>
        executer("Identité mise à jour.", () =>
          depot.modifierIdentiteUtilisateur(id, saisie)
        ),
      changerRole: (role) =>
        executer(`Rôle mis à jour : ${ROLES[role].label}.`, () =>
          depot.changerRoleUtilisateur(id, { role })
        ),
      revoquer: () =>
        executer(`Accès révoqué pour ${sujet}.`, () =>
          depot.revoquerUtilisateur(id)
        ),
      reactiver: () =>
        executer(`Accès rétabli pour ${sujet}.`, () =>
          depot.reactiverUtilisateur(id)
        ),
    },
  };
}

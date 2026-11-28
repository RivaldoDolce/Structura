import { useState } from "react";

import { useRessource } from "@/hooks/use-ressource";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { capacitesChantiers } from "./capacites";

import type { CapacitesChantiers } from "./capacites";
import type { RoleKey } from "@contracts/roles";
import type { EtatRessource } from "@/hooks/use-ressource";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Chantier } from "@/schemas/chantier";

/**
 * État de la liste des chantiers.
 *
 * La supervision ne mute rien depuis cette liste : elle lit, filtre et ouvre
 * un dossier. Les décisions opérationnelles appartiennent au détail, qui
 * dispose de son propre hook.
 */
export interface EtatChantiersEcran {
  etat: EtatRessource<Chantier[]>;
  chantiers: Chantier[];
  capacites: CapacitesChantiers;
  recharger: () => void;
}

export function useChantiersEcran(
  depot: AdminRepository,
  role: RoleKey
): EtatChantiersEcran {
  const [tentative, setTentative] = useState(0);
  const capacites = capacitesChantiers(role);

  const etat = useRessource(
    () =>
      capacites.lire
        ? depot.listChantiers()
        : Promise.reject(
            new ErreurRepository(
              "FORBIDDEN",
              "Ce rôle n’a pas le droit de lire les chantiers."
            )
          ),
    [depot, tentative, capacites.lire]
  );

  return {
    etat,
    chantiers: etat.statut === "succes" ? etat.donnees : [],
    capacites,
    recharger: () => setTentative((compteur) => compteur + 1),
  };
}

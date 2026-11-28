import { ROLES } from "@contracts/roles";

import { Bouton, Champ, Selecteur } from "@/components/ui";
import {
  LIBELLES_STATUTS_UTILISATEUR,
  LONGUEUR_RECHERCHE_UTILISATEUR_MAX,
  STATUTS_UTILISATEUR,
} from "@/domaine/utilisateurs";

import { filtresUtilisateursActifs } from "./filtres-url";

import type { RoleKey } from "@contracts/roles";
import type { FiltresUtilisateurs } from "@/schemas/utilisateurs";

const OPTIONS_ROLE = [
  { valeur: "", libelle: "Tous les rôles" },
  ...(Object.keys(ROLES) as RoleKey[]).map((role) => ({
    valeur: role,
    libelle: ROLES[role].label,
  })),
];

const OPTIONS_STATUT = [
  { valeur: "", libelle: "Tous les statuts" },
  ...STATUTS_UTILISATEUR.map((statut) => ({
    valeur: statut,
    libelle: LIBELLES_STATUTS_UTILISATEUR[statut],
  })),
];

export interface BarreFiltresUtilisateursProps {
  filtres: FiltresUtilisateurs;
  onChangement: (filtres: FiltresUtilisateurs) => void;
  onReinitialiser: () => void;
}

/** Recherche et filtres de l'annuaire : chaque valeur est lisible seule. */
export function BarreFiltresUtilisateurs({
  filtres,
  onChangement,
  onReinitialiser,
}: BarreFiltresUtilisateursProps) {
  return (
    <form
      role="search"
      aria-label="Filtrer les utilisateurs"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end"
      onSubmit={(evenement) => evenement.preventDefault()}
    >
      <Champ
        id="recherche-utilisateurs"
        label="Rechercher"
        type="search"
        maxLength={LONGUEUR_RECHERCHE_UTILISATEUR_MAX}
        value={filtres.recherche}
        placeholder="Nom, adresse, téléphone"
        onChange={(evenement) =>
          onChangement({ ...filtres, recherche: evenement.target.value })
        }
      />

      <Selecteur
        id="filtre-role-utilisateur"
        label="Rôle"
        valeur={filtres.role ?? ""}
        options={OPTIONS_ROLE}
        onChangement={(valeur) =>
          onChangement({
            ...filtres,
            role: valeur === "" ? null : (valeur as RoleKey),
          })
        }
      />

      <Selecteur
        id="filtre-statut-utilisateur"
        label="Statut"
        valeur={filtres.statut ?? ""}
        options={OPTIONS_STATUT}
        onChangement={(valeur) =>
          onChangement({
            ...filtres,
            statut: valeur === "" ? null : (valeur as FiltresUtilisateurs["statut"]),
          })
        }
      />

      {filtresUtilisateursActifs(filtres) ? (
        <Bouton variante="secondaire" onClick={onReinitialiser}>
          Réinitialiser
        </Bouton>
      ) : (
        <span aria-hidden="true" />
      )}
    </form>
  );
}

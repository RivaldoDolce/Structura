import { Bouton, Champ, Selecteur } from "@/components/ui";
import {
  ACTIONS_AUDIT,
  ENTITES_AUDIT,
  LIBELLES_ACTIONS_AUDIT,
  LIBELLES_ENTITES_AUDIT,
  LIBELLES_PERIODES_ACTIVITE,
  PERIODES_ACTIVITE,
} from "@/domaine/activite";
import { LONGUEUR_RECHERCHE_ACTIVITE_MAX } from "@/schemas/activite";

import { filtresActiviteActifs } from "./filtres-url";

import type { FiltresActivite } from "@/schemas/activite";

const OPTIONS_ACTION = [
  { valeur: "", libelle: "Toutes les actions" },
  ...ACTIONS_AUDIT.map((action) => ({
    valeur: action,
    libelle: LIBELLES_ACTIONS_AUDIT[action],
  })),
];

const OPTIONS_ENTITE = [
  { valeur: "", libelle: "Toutes les entités" },
  ...ENTITES_AUDIT.map((entite) => ({
    valeur: entite,
    libelle: LIBELLES_ENTITES_AUDIT[entite],
  })),
];

const OPTIONS_PERIODE = [
  { valeur: "", libelle: "Toute la période" },
  ...PERIODES_ACTIVITE.map((periode) => ({
    valeur: periode,
    libelle: LIBELLES_PERIODES_ACTIVITE[periode],
  })),
];

export interface ProprietesBarreFiltresActivite {
  filtres: FiltresActivite;
  onChangement: (filtres: FiltresActivite) => void;
  onReinitialiser: () => void;
}

/** Recherche, nature, entité et période : quatre axes, une seule adresse. */
export function BarreFiltresActivite({
  filtres,
  onChangement,
  onReinitialiser,
}: ProprietesBarreFiltresActivite) {
  return (
    <form
      role="search"
      aria-label="Filtrer le journal d'activité"
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] xl:items-end"
      onSubmit={(evenement) => evenement.preventDefault()}
    >
      <Champ
        id="recherche-activite"
        label="Rechercher"
        type="search"
        maxLength={LONGUEUR_RECHERCHE_ACTIVITE_MAX}
        value={filtres.recherche}
        placeholder="Acteur, résumé, identifiant"
        onChange={(evenement) =>
          onChangement({ ...filtres, recherche: evenement.target.value })
        }
      />

      <Selecteur
        id="filtre-action-activite"
        label="Action"
        valeur={filtres.action ?? ""}
        options={OPTIONS_ACTION}
        onChangement={(valeur) =>
          onChangement({
            ...filtres,
            action: valeur === "" ? null : (valeur as FiltresActivite["action"]),
          })
        }
      />

      <Selecteur
        id="filtre-entite-activite"
        label="Entité"
        valeur={filtres.entite ?? ""}
        options={OPTIONS_ENTITE}
        onChangement={(valeur) =>
          onChangement({
            ...filtres,
            entite: valeur === "" ? null : (valeur as FiltresActivite["entite"]),
          })
        }
      />

      <Selecteur
        id="filtre-periode-activite"
        label="Période"
        valeur={filtres.periode ?? ""}
        options={OPTIONS_PERIODE}
        onChangement={(valeur) =>
          onChangement({
            ...filtres,
            periode: valeur === "" ? null : (valeur as FiltresActivite["periode"]),
          })
        }
      />

      {filtresActiviteActifs(filtres) ? (
        <Bouton variante="secondaire" onClick={onReinitialiser}>
          Réinitialiser
        </Bouton>
      ) : (
        <span aria-hidden="true" />
      )}
    </form>
  );
}

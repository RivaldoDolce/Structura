import { RotateCcw, Search } from "lucide-react";

import { Bouton, Champ, Selecteur } from "@/components/ui";
import {
  LIBELLES_STATUTS_COMMANDE,
  LIBELLES_TYPES_COMMANDE,
  STATUTS_COMMANDE,
  TYPES_COMMANDE,
} from "@/domaine/commerce";
import { FILTRES_COMMANDES_VIDES } from "@/schemas/commerce";

import { filtresCommandesActifs } from "./filtres-url";

import type { FiltresCommandes } from "@/schemas/commerce";

export interface BarreFiltresCommandesProps {
  filtres: FiltresCommandes;
  resultats: number;
  total: number;
  onChangement: (filtres: FiltresCommandes) => void;
}

const TOUS = "";

/** Filtres de la liste des commandes : recherche, statut et type. */
export function BarreFiltresCommandes({
  filtres,
  resultats,
  total,
  onChangement,
}: BarreFiltresCommandesProps) {
  const actifs = filtresCommandesActifs(filtres);

  return (
    <div className="border-ligne bg-surface flex flex-wrap items-end gap-3 rounded-lg border px-3 py-3">
      <div className="min-w-48 flex-1">
        <Champ
          id="filtre-commandes-recherche"
          label="Recherche"
          type="search"
          value={filtres.recherche}
          placeholder="Référence, client, article…"
          onChange={(evenement) =>
            onChangement({ ...filtres, recherche: evenement.target.value })
          }
        />
      </div>

      <div className="w-44">
        <Selecteur
          id="filtre-commandes-statut"
          label="Statut"
          valeur={filtres.statut ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Tous les statuts" },
            ...STATUTS_COMMANDE.map((statut) => ({
              valeur: statut,
              libelle: LIBELLES_STATUTS_COMMANDE[statut],
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              statut: valeur === TOUS ? null : (valeur as FiltresCommandes["statut"]),
            })
          }
        />
      </div>

      <div className="w-52">
        <Selecteur
          id="filtre-commandes-type"
          label="Type"
          valeur={filtres.type ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Tous les types" },
            ...TYPES_COMMANDE.map((type) => ({
              valeur: type,
              libelle: LIBELLES_TYPES_COMMANDE[type],
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              type: valeur === TOUS ? null : (valeur as FiltresCommandes["type"]),
            })
          }
        />
      </div>

      <div className="flex items-center gap-2">
        {actifs ? (
          <Bouton
            variante="discret"
            taille="petit"
            icone={<RotateCcw aria-hidden="true" className="size-3.5" strokeWidth={1.75} />}
            onClick={() => onChangement(FILTRES_COMMANDES_VIDES)}
          >
            Réinitialiser les filtres
          </Bouton>
        ) : null}

        <p className="text-encre-2 flex items-center gap-1.5 text-sm tabular-nums">
          <Search aria-hidden="true" className="text-encre-3 size-3.5" strokeWidth={1.75} />
          {`${resultats} sur ${total}`}
        </p>
      </div>
    </div>
  );
}

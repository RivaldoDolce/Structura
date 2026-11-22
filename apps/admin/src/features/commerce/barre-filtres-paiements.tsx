import { RotateCcw, Search } from "lucide-react";

import { Bouton, Champ, Selecteur } from "@/components/ui";
import {
  LIBELLES_MOYENS_PAIEMENT,
  LIBELLES_STATUTS_PAIEMENT,
  MOYENS_PAIEMENT,
  STATUTS_PAIEMENT,
} from "@/domaine/commerce";
import { FILTRES_PAIEMENTS_VIDES } from "@/schemas/commerce";

import { filtresPaiementsActifs } from "./filtres-url";

import type { FiltresPaiements } from "@/schemas/commerce";

export interface BarreFiltresPaiementsProps {
  filtres: FiltresPaiements;
  resultats: number;
  total: number;
  onChangement: (filtres: FiltresPaiements) => void;
}

const TOUS = "";

/** Filtres de la liste des paiements : recherche, statut et moyen. */
export function BarreFiltresPaiements({
  filtres,
  resultats,
  total,
  onChangement,
}: BarreFiltresPaiementsProps) {
  const actifs = filtresPaiementsActifs(filtres);

  return (
    <div className="border-ligne bg-surface flex flex-wrap items-end gap-3 rounded-lg border px-3 py-3">
      <div className="min-w-48 flex-1">
        <Champ
          id="filtre-paiements-recherche"
          label="Recherche"
          type="search"
          value={filtres.recherche}
          placeholder="Référence CinetPay, commande, client…"
          onChange={(evenement) =>
            onChangement({ ...filtres, recherche: evenement.target.value })
          }
        />
      </div>

      <div className="w-44">
        <Selecteur
          id="filtre-paiements-statut"
          label="Statut"
          valeur={filtres.statut ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Tous les statuts" },
            ...STATUTS_PAIEMENT.map((statut) => ({
              valeur: statut,
              libelle: LIBELLES_STATUTS_PAIEMENT[statut],
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              statut: valeur === TOUS ? null : (valeur as FiltresPaiements["statut"]),
            })
          }
        />
      </div>

      <div className="w-52">
        <Selecteur
          id="filtre-paiements-moyen"
          label="Moyen"
          valeur={filtres.moyen ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Tous les moyens" },
            ...MOYENS_PAIEMENT.map((moyen) => ({
              valeur: moyen,
              libelle: LIBELLES_MOYENS_PAIEMENT[moyen],
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              moyen: valeur === TOUS ? null : (valeur as FiltresPaiements["moyen"]),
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
            onClick={() => onChangement(FILTRES_PAIEMENTS_VIDES)}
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

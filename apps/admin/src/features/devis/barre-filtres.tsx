import { RotateCcw, Search } from "lucide-react";

import { Bouton, Champ, Selecteur } from "@/components/ui";
import { LIBELLES_STATUTS_DEVIS, STATUTS_DEVIS } from "@/domaine/devis";
import { FILTRES_DEVIS_VIDES } from "@/schemas/devis";

import { filtresDevisActifs } from "./filtres-url";

import type { FiltresDevis } from "@/schemas/devis";

export interface BarreFiltresDevisProps {
  filtres: FiltresDevis;
  resultats: number;
  total: number;
  onChangement: (filtres: FiltresDevis) => void;
}

const TOUS = "";

export function BarreFiltresDevis({
  filtres,
  resultats,
  total,
  onChangement,
}: BarreFiltresDevisProps) {
  const actifs = filtresDevisActifs(filtres);

  return (
    <div className="border-ligne bg-surface flex flex-wrap items-end gap-3 rounded-lg border px-3 py-3">
      <div className="min-w-48 flex-1">
        <Champ
          id="filtre-devis-recherche"
          label="Recherche"
          type="search"
          value={filtres.recherche}
          placeholder="Référence, client, email…"
          onChange={(evenement) =>
            onChangement({ ...filtres, recherche: evenement.target.value })
          }
        />
      </div>

      <div className="w-48">
        <Selecteur
          id="filtre-devis-statut"
          label="Statut"
          valeur={filtres.statut ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Tous les statuts" },
            ...STATUTS_DEVIS.map((statut) => ({
              valeur: statut,
              libelle: LIBELLES_STATUTS_DEVIS[statut],
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              statut: valeur === TOUS ? null : (valeur as FiltresDevis["statut"]),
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
            onClick={() => onChangement(FILTRES_DEVIS_VIDES)}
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

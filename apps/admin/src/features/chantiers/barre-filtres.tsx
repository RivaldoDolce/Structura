import { RotateCcw, Search } from "lucide-react";

import { Bouton, Champ, Selecteur } from "@/components/ui";
import { LIBELLES_PHASES_CHANTIER, PHASES_CHANTIER } from "@/domaine/chantiers";
import { FILTRES_CHANTIERS_VIDES } from "@/schemas/chantier";

import { filtresChantiersActifs } from "./filtres-url";

import type { FiltresChantiers } from "@/schemas/chantier";

export interface BarreFiltresChantiersProps {
  filtres: FiltresChantiers;
  resultats: number;
  total: number;
  onChangement: (filtres: FiltresChantiers) => void;
}

const TOUTES = "";

/** Filtres de la liste des chantiers : recherche et phase. */
export function BarreFiltresChantiers({
  filtres,
  resultats,
  total,
  onChangement,
}: BarreFiltresChantiersProps) {
  const actifs = filtresChantiersActifs(filtres);

  return (
    <div className="border-ligne bg-surface flex flex-wrap items-end gap-3 rounded-md border px-3 py-2.5">
      <div className="min-w-48 flex-1">
        <Champ
          id="filtre-chantiers-recherche"
          label="Recherche"
          type="search"
          value={filtres.recherche}
          placeholder="Référence, titre, client, localisation…"
          onChange={(evenement) =>
            onChangement({ ...filtres, recherche: evenement.target.value })
          }
        />
      </div>

      <div className="w-52">
        <Selecteur
          id="filtre-chantiers-phase"
          label="Phase"
          valeur={filtres.phase ?? TOUTES}
          options={[
            { valeur: TOUTES, libelle: "Toutes les phases" },
            ...PHASES_CHANTIER.map((phase) => ({
              valeur: phase,
              libelle: LIBELLES_PHASES_CHANTIER[phase],
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              phase: valeur === TOUTES ? null : (valeur as FiltresChantiers["phase"]),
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
            onClick={() => onChangement(FILTRES_CHANTIERS_VIDES)}
          >
            Réinitialiser les filtres
          </Bouton>
        ) : null}

        <p className="text-encre-2 flex items-center gap-1.5 whitespace-nowrap text-sm">
          <Search aria-hidden="true" className="text-encre-3 size-3.5" strokeWidth={1.75} />
          {`${resultats} sur ${total}`}
        </p>
      </div>
    </div>
  );
}

import { RotateCcw, Search } from "lucide-react";

import { Bouton, Champ, Selecteur } from "@/components/ui";
import { TYPES_TRANSACTION } from "@/domaine/immobilier";
import { FILTRES_BIENS_VIDES } from "@/schemas/immobilier";

import { filtresBiensActifs, TOUS } from "./filtres-url";

import type { StatutPublication } from "@/schemas/base";
import type { FiltresBiens } from "@/schemas/immobilier";

export interface BarreFiltresBiensProps {
  filtres: FiltresBiens;
  resultats: number;
  total: number;
  onChangement: (filtres: FiltresBiens) => void;
}

export function BarreFiltresBiens({
  filtres,
  resultats,
  total,
  onChangement,
}: BarreFiltresBiensProps) {
  const actifs = filtresBiensActifs(filtres);

  return (
    <div className="border-ligne bg-surface flex flex-wrap items-end gap-3 rounded-lg border px-3 py-3">
      <div className="min-w-48 flex-1">
        <Champ
          id="filtre-biens-recherche"
          label="Recherche"
          type="search"
          value={filtres.recherche}
          placeholder="Référence, titre, localisation…"
          onChange={(evenement) =>
            onChangement({ ...filtres, recherche: evenement.target.value })
          }
        />
      </div>

      <div className="w-48">
        <Selecteur
          id="filtre-biens-type"
          label="Type de transaction"
          valeur={filtres.type ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Tous les types" },
            ...TYPES_TRANSACTION.map((type) => ({
              valeur: type,
              libelle: type === "VENTE" ? "À vendre" : "À louer",
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              type: valeur === TOUS ? null : (valeur as typeof TYPES_TRANSACTION[number]),
            })
          }
        />
      </div>

      <div className="w-44">
        <Selecteur
          id="filtre-biens-statut"
          label="Statut"
          valeur={filtres.statut ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Tous les statuts" },
            { valeur: "BROUILLON", libelle: "Brouillons" },
            { valeur: "PUBLIE", libelle: "Publiés" },
            { valeur: "ARCHIVE", libelle: "Archivés" },
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              statut: valeur === TOUS ? null : (valeur as StatutPublication),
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
            onClick={() => onChangement(FILTRES_BIENS_VIDES)}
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

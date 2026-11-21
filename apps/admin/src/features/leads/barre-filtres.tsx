import { RotateCcw, Search } from "lucide-react";

import { Bouton, Champ, Selecteur } from "@/components/ui";
import { SOURCES_LEAD, LIBELLES_SOURCES, STATUTS_LEAD, LIBELLES_STATUTS } from "@/domaine/leads";
import { FILTRES_LEADS_VIDES } from "@/schemas/leads";

import { filtresLeadsActifs } from "./filtres-url";

import type { FiltresLeads } from "@/schemas/leads";

export interface BarreFiltresLeadsProps {
  filtres: FiltresLeads;
  resultats: number;
  total: number;
  onChangement: (filtres: FiltresLeads) => void;
}

const TOUS = "";

export function BarreFiltresLeads({
  filtres,
  resultats,
  total,
  onChangement,
}: BarreFiltresLeadsProps) {
  const actifs = filtresLeadsActifs(filtres);

  return (
    <div className="border-ligne bg-surface flex flex-wrap items-end gap-3 rounded-lg border px-3 py-3">
      <div className="min-w-48 flex-1">
        <Champ
          id="filtre-leads-recherche"
          label="Recherche"
          type="search"
          value={filtres.recherche}
          placeholder="Référence, nom, ville…"
          onChange={(evenement) =>
            onChangement({ ...filtres, recherche: evenement.target.value })
          }
        />
      </div>

      <div className="w-48">
        <Selecteur
          id="filtre-leads-source"
          label="Source"
          valeur={filtres.source ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Toutes les sources" },
            ...SOURCES_LEAD.map((source) => ({
              valeur: source,
              libelle: LIBELLES_SOURCES[source],
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              source: valeur === TOUS ? null : (valeur as typeof SOURCES_LEAD[number]),
            })
          }
        />
      </div>

      <div className="w-44">
        <Selecteur
          id="filtre-leads-statut"
          label="Statut"
          valeur={filtres.statut ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Tous les statuts" },
            ...STATUTS_LEAD.map((statut) => ({
              valeur: statut,
              libelle: LIBELLES_STATUTS[statut],
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              statut: valeur === TOUS ? null : (valeur as FiltresLeads["statut"]),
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
            onClick={() => onChangement(FILTRES_LEADS_VIDES)}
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

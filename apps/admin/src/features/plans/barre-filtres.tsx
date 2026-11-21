import { RotateCcw, Search } from "lucide-react";

import { Bouton, Champ, Selecteur } from "@/components/ui";
import { LIBELLES_TYPES_BATIMENT, TYPES_BATIMENT } from "@/domaine/plan";
import { FILTRES_PLANS_VIDES } from "@/schemas/plan";

import { filtresPlansActifs } from "./filtres-url";

import type { TypeBatiment } from "@/domaine/plan";
import type { FiltresPlans } from "@/schemas/plan";

/**
 * Barre de filtres du catalogue.
 *
 * Chaque filtre est un champ nommé et un état lisible : l'opérateur sait
 * toujours sur quoi il filtre, et peut le défaire. Les filtres vivent dans
 * l'adresse ; cette barre ne garde aucun état propre, deux sources de vérité
 * pour la même sélection finiraient par diverger.
 */
export interface BarreFiltresPlansProps {
  filtres: FiltresPlans;
  resultats: number;
  total: number;
  onChangement: (filtres: FiltresPlans) => void;
}

const TOUS = "";

export function BarreFiltresPlans({
  filtres,
  resultats,
  total,
  onChangement,
}: BarreFiltresPlansProps) {
  const actifs = filtresPlansActifs(filtres);

  return (
    <div className="border-ligne bg-surface flex flex-wrap items-end gap-3 rounded-lg border px-3 py-3">
      <div className="min-w-48 flex-1">
        <Champ
          id="filtre-plans-recherche"
          label="Recherche"
          type="search"
          value={filtres.recherche}
          placeholder="Référence, titre, description…"
          onChange={(evenement) =>
            onChangement({ ...filtres, recherche: evenement.target.value })
          }
        />
      </div>

      <div className="w-48">
        <Selecteur
          id="filtre-plans-type"
          label="Type de bâtiment"
          valeur={filtres.type ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Tous les types" },
            ...TYPES_BATIMENT.map((type) => ({
              valeur: type,
              libelle: LIBELLES_TYPES_BATIMENT[type],
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              type: valeur === TOUS ? null : (valeur as TypeBatiment),
            })
          }
        />
      </div>

      <div className="w-44">
        <Selecteur
          id="filtre-plans-statut"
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
              statut: valeur === TOUS ? null : (valeur as FiltresPlans["statut"]),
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
            onClick={() => onChangement(FILTRES_PLANS_VIDES)}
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

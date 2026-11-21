import { RotateCcw, Search } from "lucide-react";

import { Bouton, Champ, Selecteur } from "@/components/ui";
import { ESSENCES_BOIS, LIBELLES_ESSENCES } from "@/domaine/ebenisterie";
import { FILTRES_PRODUITS_VIDES } from "@/schemas/ebenisterie";

import { filtresProduitsActifs } from "./filtres-url";

import type { EssenceBois } from "@/domaine/ebenisterie";
import type { StatutPublication } from "@/schemas/base";
import type { FiltresProduits } from "@/schemas/ebenisterie";

/**
 * Barre de filtres du catalogue d'ébénisterie.
 *
 * Chaque filtre est un champ nommé et un état lisible : l'opérateur sait
 * toujours sur quoi il filtre, et peut le défaire. Les filtres vivent dans
 * l'adresse ; cette barre ne garde aucun état propre, deux sources de vérité
 * pour la même sélection finiraient par diverger.
 */
export interface BarreFiltresProduitsProps {
  filtres: FiltresProduits;
  resultats: number;
  total: number;
  onChangement: (filtres: FiltresProduits) => void;
}

const TOUS = "";

export function BarreFiltresProduits({
  filtres,
  resultats,
  total,
  onChangement,
}: BarreFiltresProduitsProps) {
  const actifs = filtresProduitsActifs(filtres);

  return (
    <div className="border-ligne bg-surface flex flex-wrap items-end gap-3 rounded-lg border px-3 py-3">
      <div className="min-w-48 flex-1">
        <Champ
          id="filtre-produits-recherche"
          label="Recherche"
          type="search"
          value={filtres.recherche}
          placeholder="Référence, nom, description…"
          onChange={(evenement) =>
            onChangement({ ...filtres, recherche: evenement.target.value })
          }
        />
      </div>

      <div className="w-48">
        <Selecteur
          id="filtre-produits-essence"
          label="Essence de bois"
          valeur={filtres.essence ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Toutes les essences" },
            ...ESSENCES_BOIS.map((essence: EssenceBois) => ({
              valeur: essence,
              libelle: LIBELLES_ESSENCES[essence],
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              essence: valeur === TOUS ? null : (valeur as EssenceBois),
            })
          }
        />
      </div>

      <div className="w-44">
        <Selecteur
          id="filtre-produits-statut"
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
            onClick={() => onChangement(FILTRES_PRODUITS_VIDES)}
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
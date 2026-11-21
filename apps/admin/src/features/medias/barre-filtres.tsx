import { RotateCcw, Search } from "lucide-react";

import { Bouton, Case, Champ, Selecteur } from "@/components/ui";

import type { FiltresMedias } from "@/schemas/media";

/**
 * Barre de filtres de la médiathèque.
 *
 * Chaque filtre est un champ **nommé** et un état lisible : un opérateur sait
 * toujours sur quoi il filtre, et peut le défaire. Les filtres vivent dans
 * l'adresse (M4) ; cette barre ne fait que les rendre visibles et les réécrire,
 * sans jamais garder d'état propre — deux sources de vérité pour la même
 * sélection finiraient par diverger.
 */
export interface BarreFiltresProps {
  filtres: FiltresMedias;
  /** Dossiers réellement présents : la liste ne s'invente pas. */
  dossiers: readonly string[];
  /** Nombre d'actifs affichés, et total connu de la bibliothèque. */
  resultats: number;
  total: number;
  onChangement: (filtres: FiltresMedias) => void;
}

const TOUS = "";

export function BarreFiltres({
  filtres,
  dossiers,
  resultats,
  total,
  onChangement,
}: BarreFiltresProps) {
  const actifs = filtres.recherche.trim().length > 0 || filtres.nature !== null || filtres.dossier !== null;

  return (
    <div className="border-ligne bg-surface flex flex-wrap items-end gap-3 rounded-lg border px-3 py-3">
      <div className="min-w-48 flex-1">
        <Champ
          id="filtre-recherche"
          label="Recherche"
          type="search"
          value={filtres.recherche}
          placeholder="Nom, titre, texte alternatif…"
          onChange={(evenement) => onChangement({ ...filtres, recherche: evenement.target.value })}
        />
      </div>

      <div className="w-44">
        <Selecteur
          id="filtre-nature"
          label="Type"
          valeur={filtres.nature ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Images et documents" },
            { valeur: "image", libelle: "Images seules" },
            { valeur: "document", libelle: "Documents seuls" },
          ]}
          onChangement={(valeur) =>
            onChangement({ ...filtres, nature: valeur === TOUS ? null : valeur === "image" ? "image" : "document" })
          }
        />
      </div>

      <div className="w-44">
        <Selecteur
          id="filtre-dossier"
          label="Dossier"
          valeur={filtres.dossier ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Tous les dossiers" },
            ...dossiers.map((dossier) => ({ valeur: dossier, libelle: dossier })),
          ]}
          onChangement={(valeur) => onChangement({ ...filtres, dossier: valeur === TOUS ? null : valeur })}
        />
      </div>

      <Case
        id="filtre-archives"
        label="Afficher les archives"
        indice="Les médias archivés restent consultables, ils ne sont plus publiables."
        checked={filtres.archives}
        onChange={(evenement) => onChangement({ ...filtres, archives: evenement.target.checked })}
      />

      <div className="flex items-center gap-2">
        {actifs || filtres.archives ? (
          <Bouton
            variante="discret"
            taille="petit"
            icone={<RotateCcw aria-hidden="true" className="size-3.5" strokeWidth={1.75} />}
            onClick={() =>
              onChangement({ recherche: "", nature: null, dossier: null, archives: false })
            }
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
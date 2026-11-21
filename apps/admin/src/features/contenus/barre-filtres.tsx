import { RotateCcw, Search } from "lucide-react";

import { Bouton, Champ, Selecteur } from "@/components/ui";
import { LIBELLES_TYPE_CONTENU, TYPES_CONTENU } from "@/domaine/contenu";
import { FILTRES_CONTENUS_VIDES } from "@/schemas/contenu";

import { filtresContenusActifs } from "./filtres-url";

import type { FiltresContenus } from "@/schemas/contenu";
import type { Categorie } from "@/schemas/categorie";
import type { SectionMetier } from "@/schemas/section";

/**
 * Barre de filtres du moteur de contenus.
 *
 * Chaque filtre est un champ nommé et un état lisible : l'opérateur sait
 * toujours sur quoi il filtre, et peut le défaire. La catégorie est en cascade
 * — elle n'existe pas sans section — et la barre le montre en la désactivant
 * plutôt qu'en proposant une liste vide. Les filtres vivent dans l'adresse ;
 * cette barre ne garde aucun état propre, deux sources de vérité pour la même
 * sélection finiraient par diverger.
 */
export interface BarreFiltresProps {
  filtres: FiltresContenus;
  sections: readonly SectionMetier[];
  /** Catégories de la section choisie, ou liste vide. */
  categories: readonly Categorie[];
  resultats: number;
  total: number;
  onChangement: (filtres: FiltresContenus) => void;
}

const TOUS = "";

export function BarreFiltres({
  filtres,
  sections,
  categories,
  resultats,
  total,
  onChangement,
}: BarreFiltresProps) {
  const actifs = filtresContenusActifs(filtres);
  const categorieHorsListe =
    filtres.categorie !== null && !categories.some((categorie) => categorie.id === filtres.categorie);

  return (
    <div className="border-ligne bg-surface flex flex-wrap items-end gap-3 rounded-lg border px-3 py-3">
      <div className="min-w-48 flex-1">
        <Champ
          id="filtre-contenus-recherche"
          label="Recherche"
          type="search"
          value={filtres.recherche}
          placeholder="Titre, extrait, adresse…"
          onChange={(evenement) =>
            onChangement({ ...filtres, recherche: evenement.target.value })
          }
        />
      </div>

      <div className="w-52">
        <Selecteur
          id="filtre-contenus-section"
          label="Section"
          valeur={filtres.section ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Toutes les sections" },
            ...sections.map((section) => ({
              valeur: section.id,
              libelle: section.supprimeLe === null ? section.nom : `${section.nom} (archivée)`,
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              section: valeur === TOUS ? null : valeur,
              // La catégorie appartient à sa section : en changer vide la
              // sélection, sinon la liste afficherait un croisement impossible.
              categorie: null,
            })
          }
        />
      </div>

      <div className="w-52">
        <Selecteur
          id="filtre-contenus-categorie"
          label="Catégorie"
          valeur={filtres.categorie ?? TOUS}
          disabled={filtres.section === null}
          options={[
            {
              valeur: TOUS,
              libelle:
                filtres.section === null ? "Choisissez une section" : "Toutes les catégories",
            },
            ...categories.map((categorie) => ({ valeur: categorie.id, libelle: categorie.nom })),
            ...(categorieHorsListe
              ? [{ valeur: filtres.categorie ?? TOUS, libelle: "Catégorie archivée" }]
              : []),
          ]}
          onChangement={(valeur) =>
            onChangement({ ...filtres, categorie: valeur === TOUS ? null : valeur })
          }
        />
      </div>

      <div className="w-44">
        <Selecteur
          id="filtre-contenus-type"
          label="Type"
          valeur={filtres.type ?? TOUS}
          options={[
            { valeur: TOUS, libelle: "Tous les types" },
            ...TYPES_CONTENU.map((type) => ({
              valeur: type,
              libelle: LIBELLES_TYPE_CONTENU[type],
            })),
          ]}
          onChangement={(valeur) =>
            onChangement({
              ...filtres,
              type: valeur === TOUS ? null : (valeur as FiltresContenus["type"]),
            })
          }
        />
      </div>

      <div className="w-44">
        <Selecteur
          id="filtre-contenus-statut"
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
              statut: valeur === TOUS ? null : (valeur as FiltresContenus["statut"]),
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
            onClick={() => onChangement(FILTRES_CONTENUS_VIDES)}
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

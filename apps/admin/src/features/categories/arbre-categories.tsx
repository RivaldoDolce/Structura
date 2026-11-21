import { useNavigate } from "react-router-dom";

import { Badge, Bouton, Panneau } from "@/components/ui";
import { PROFONDEUR_MAX } from "@/domaine/categories";
import { formatDate } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { ActionsCategorie } from "./actions-categorie";
import { fratrieDe } from "./liste-categories";

import type { CapacitesCategories } from "./capacites";
import type { ActionsCategories } from "./use-categories-ecran";
import type { LigneArbre } from "@/domaine/categories";
import type { Categorie } from "@/schemas/categorie";

/**
 * Arbre des catégories d'une section, en lignes indentées.
 *
 * Une liste, pas une grille de cartes : l'arbre se lit verticalement, on y
 * compare des fratries, on y déplace des lignes. L'indentation suit la
 * profondeur réelle (0, 1, 2) — le lecteur d'écran, lui, n'a que la
 * structure sémantique : chaque ligne est une entrée de liste, le niveau
 * est porté par les données, pas par la seule mise en forme.
 */
export interface ArbreCategoriesProps {
  sectionId: string;
  /** Liste complète de la section : la base des calculs de fratrie. */
  categories: readonly Categorie[];
  /** Lignes visibles, ordonnées, filles d'archives déjà masquées. */
  lignes: readonly LigneArbre[];
  capacites: CapacitesCategories;
  actions: ActionsCategories;
}

export function ArbreCategories({
  sectionId,
  categories,
  lignes,
  capacites,
  actions,
}: ArbreCategoriesProps) {
  const naviguer = useNavigate();
  const cheminNouvelle = (parentId: string | null): string =>
    `${cheminAdmin(`/structure/sections/${sectionId}/categories/nouvelle`)}${
      parentId ? `?parentId=${parentId}` : ""
    }`;

  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">Arbre des catégories</h2>
        {capacites.creer ? (
          <Bouton
            variante="primaire"
            taille="petit"
            onClick={() => naviguer(cheminNouvelle(null))}
          >
            Nouvelle catégorie
          </Bouton>
        ) : null}
      </div>

      <ul className="divide-ligne divide-y">
        {lignes.map(({ categorie, profondeur }) => (
          <LigneArbre
            key={categorie.id}
            sectionId={sectionId}
            categorie={categorie}
            profondeur={profondeur}
            categories={categories}
            capacites={capacites}
            actions={actions}
            onNouvelleSousCategorie={() => naviguer(cheminNouvelle(categorie.id))}
          />
        ))}
      </ul>
    </Panneau>
  );
}

interface LigneArbreProps {
  sectionId: string;
  categorie: Categorie;
  profondeur: number;
  categories: readonly Categorie[];
  capacites: CapacitesCategories;
  actions: ActionsCategories;
  onNouvelleSousCategorie: () => void;
}

function LigneArbre({
  sectionId,
  categorie,
  profondeur,
  categories,
  capacites,
  actions,
  onNouvelleSousCategorie,
}: LigneArbreProps) {
  const naviguer = useNavigate();
  const fratrie = fratrieDe(categorie, categories);
  const rang = fratrie.findIndex((c) => c.id === categorie.id);

  return (
    <li
      className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5 pr-4"
      style={{ paddingInlineStart: `${16 + profondeur * 24}px` }}
    >
      <div className="flex min-w-0 flex-col">
        <span className="text-encre truncate text-sm font-medium">{categorie.nom}</span>
        <span className="text-encre-3 truncate font-mono text-xs">/{categorie.slug}</span>
      </div>

      <StatutCategorie categorie={categorie} />

      <span className="text-encre-2 ml-auto text-sm tabular-nums">
        {categorie.nbContenus} contenu{categorie.nbContenus > 1 ? "s" : ""}
      </span>
      <span className="text-encre-3 hidden text-sm tabular-nums sm:inline">
        {formatDate(categorie.misAJourLe)}
      </span>

      <div className="flex flex-wrap items-center justify-end gap-1">
        {capacites.creer && !categorie.supprimeLe && profondeur < PROFONDEUR_MAX ? (
          <Bouton
            variante="discret"
            taille="petit"
            onClick={onNouvelleSousCategorie}
            aria-label={`Ajouter une sous-catégorie à « ${categorie.nom} »`}
          >
            Sous-catégorie
          </Bouton>
        ) : null}

        {capacites.modifier && !categorie.supprimeLe ? (
          <Bouton
            variante="discret"
            taille="petit"
            onClick={() =>
              naviguer(cheminAdmin(`/structure/sections/${sectionId}/categories/${categorie.id}`))
            }
          >
            Modifier
          </Bouton>
        ) : null}

        <ActionsCategorie
          categorie={categorie}
          rang={rang}
          total={fratrie.length}
          capacites={capacites}
          actions={actions}
        />
      </div>
    </li>
  );
}

/** Le statut éditorial, écrit : la couleur ne fait que le confirmer. */
function StatutCategorie({ categorie }: { categorie: Categorie }) {
  if (categorie.supprimeLe) {
    return <Badge ton="neutre">Archivée</Badge>;
  }
  return categorie.publie ? (
    <Badge ton="succes">Publié</Badge>
  ) : (
    <Badge ton="attention">Brouillon</Badge>
  );
}

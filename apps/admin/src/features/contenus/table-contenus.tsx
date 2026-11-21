import { Link, useLocation, useNavigate } from "react-router-dom";

import { BadgeStatut, Bouton, Panneau } from "@/components/ui";
import { LIBELLES_TYPE_CONTENU } from "@/domaine/contenu";
import { formatDate } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { ActionsContenu } from "./actions-contenu";

import type { CapacitesContenus } from "./capacites";
import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { ActionsContenus } from "./use-contenus-ecran";
import type { Contenu } from "@/schemas/contenu";

/**
 * Table dense des contenus (cahier §15.1).
 *
 * C'est une file de travail, pas une vitrine : chaque colonne répond à une
 * question que l'opérateur se pose avant d'agir — de quel type, rattaché où,
 * publié ou non, et quand. Le statut est écrit en toutes lettres : la couleur
 * le confirme, elle ne le porte jamais seule.
 *
 * Les noms de section et de catégorie sont projetés depuis le référentiel, pas
 * recopiés dans le DTO : un renommage se voit immédiatement dans la table.
 */
export interface TableContenusProps {
  contenus: Contenu[];
  references: ReferencesEditoriales;
  capacites: CapacitesContenus;
  actions: ActionsContenus;
  /** Faux quand aucune action n'est permise : la colonne n'a alors pas lieu d'être. */
  colonneActions: boolean;
}

export function TableContenus({
  contenus,
  references,
  capacites,
  actions,
  colonneActions,
}: TableContenusProps) {
  const naviguer = useNavigate();
  const location = useLocation();

  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">Liste des contenus</h2>
        {capacites.creer ? (
          <Bouton
            variante="primaire"
            taille="petit"
            onClick={() => naviguer(cheminAdmin("/contenus/nouvelle"))}
          >
            Nouveau contenu
          </Bouton>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            Contenus du site public, dernière modification d'abord
          </caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Contenu</EnTete>
              <EnTete>Type</EnTete>
              <EnTete>Rattachement</EnTete>
              <EnTete>Statut</EnTete>
              <EnTete>Publication</EnTete>
              <EnTete>Modifié le</EnTete>
              {colonneActions ? <EnTete aligne="droite">Actions</EnTete> : null}
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {contenus.map((contenu) => {
              const section = references.sectionsParId.get(contenu.sectionId);
              const categorie =
                contenu.categorieId === null
                  ? undefined
                  : references.categoriesParId.get(contenu.categorieId);
              const modifiable = capacites.modifier && contenu.statut !== "ARCHIVE";

              return (
                <tr key={contenu.id} className="align-middle">
                  <td className="px-4 py-2.5">
                    {modifiable ? (
                      <Link
                        to={{
                          pathname: cheminAdmin(`/contenus/${contenu.id}`),
                          search: location.search,
                        }}
                        className="text-encre font-medium underline-offset-2 hover:underline focus-visible:underline"
                      >
                        {contenu.titre}
                      </Link>
                    ) : (
                      <span className="text-encre font-medium">{contenu.titre}</span>
                    )}
                    <span className="text-encre-3 block font-mono text-xs">/{contenu.slug}</span>
                  </td>

                  <td className="px-4 py-2.5">
                    <span className="text-encre-2 font-mono text-[0.6875rem] font-semibold tracking-wide uppercase">
                      {LIBELLES_TYPE_CONTENU[contenu.type]}
                    </span>
                  </td>

                  <td className="px-4 py-2.5">
                    <span className="text-encre block">{section?.nom ?? "Section inconnue"}</span>
                    <span className="text-encre-3 block text-xs">
                      {categorie?.nom ?? "Sans catégorie"}
                    </span>
                  </td>

                  <td className="px-4 py-2.5">
                    <BadgeStatut statut={contenu.statut} />
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                    {formatDate(contenu.publieLe)}
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                    {formatDate(contenu.misAJourLe)}
                  </td>

                  {colonneActions ? (
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        {modifiable ? (
                          <Bouton
                            variante="discret"
                            taille="petit"
                            onClick={() =>
                              naviguer({
                                pathname: cheminAdmin(`/contenus/${contenu.id}`),
                                search: location.search,
                              })
                            }
                            aria-label={`Modifier « ${contenu.titre} »`}
                          >
                            Modifier
                          </Bouton>
                        ) : null}
                        <ActionsContenu contenu={contenu} capacites={capacites} actions={actions} />
                      </div>
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panneau>
  );
}

function EnTete({ children, aligne }: { children: string; aligne?: "droite" }) {
  return (
    <th
      scope="col"
      className={
        aligne === "droite"
          ? "text-encre-2 px-4 py-2 text-right text-xs font-semibold tracking-wide uppercase"
          : "text-encre-2 px-4 py-2 text-xs font-semibold tracking-wide uppercase"
      }
    >
      {children}
    </th>
  );
}

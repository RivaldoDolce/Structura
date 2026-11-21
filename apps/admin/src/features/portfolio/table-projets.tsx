import { Link, useLocation, useNavigate } from "react-router-dom";

import { ImageOff } from "lucide-react";

import { BadgeStatut, Bouton, Panneau } from "@/components/ui";
import { VignetteMedia } from "@/features/medias/vignette-media";
import { formatDate } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { ActionsProjet } from "./actions-projet";

import type { CapacitesPortfolio } from "./capacites";
import type { ActionsProjets } from "./use-projets-ecran";
import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { MediaAsset } from "@/schemas/media";
import type { ProjetPortfolio } from "@/schemas/portfolio";

/**
 * Table dense du portfolio (cahier §23).
 *
 * C'est une file de travail, pas une vitrine : chaque colonne répond à une
 * question que l'opérateur se pose avant d'agir — quelle réalisation, où, avec
 * quelle galerie, publiée ou non, et quand. La couverture est montrée en
 * vignette parce qu'un projet se reconnaît d'abord à son image ; le statut est
 * écrit en toutes lettres : la couleur le confirme, elle ne le porte jamais
 * seule.
 *
 * Les noms de section et de catégorie sont projetés depuis le référentiel, pas
 * recopiés dans le DTO : un renommage se voit immédiatement dans la table.
 */
export interface TableProjetsProps {
  projets: ProjetPortfolio[];
  references: ReferencesEditoriales;
  medias: readonly MediaAsset[];
  capacites: CapacitesPortfolio;
  actions: ActionsProjets;
  /** Faux quand aucune action de ligne n'est permise : la colonne disparaît. */
  colonneActions: boolean;
}

export function TableProjets({
  projets,
  references,
  medias,
  capacites,
  actions,
  colonneActions,
}: TableProjetsProps) {
  const naviguer = useNavigate();
  const location = useLocation();
  const mediasParId = new Map(medias.map((media) => [media.id, media]));

  return (
    <Panneau>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">Liste des projets</h2>
        {capacites.creer ? (
          <Bouton
            variante="primaire"
            taille="petit"
            onClick={() => naviguer(cheminAdmin("/contenu/portfolio/nouveau"))}
          >
            Nouveau projet
          </Bouton>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            Réalisations du portfolio, dernière modification d'abord
          </caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Projet</EnTete>
              <EnTete>Rattachement</EnTete>
              <EnTete>Lieu / année</EnTete>
              <EnTete>Galerie</EnTete>
              <EnTete>Statut</EnTete>
              <EnTete>Modifié le</EnTete>
              {colonneActions ? <EnTete aligne="droite">Actions</EnTete> : null}
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {projets.map((projet) => {
              const section = references.sectionsParId.get(projet.sectionId);
              const categorie =
                projet.categorieId === null
                  ? undefined
                  : references.categoriesParId.get(projet.categorieId);
              const modifiable = capacites.modifier && projet.statut !== "ARCHIVE";
              // Un projet archivé reste consultable : le lien mène à la fiche
              // en lecture seule, pas au formulaire. Sans ce lien, l'écran
              // d'édition ne serait accessible qu'en tapant l'adresse, ce qui
              // revient à ne pas rendre le travail consultable.
              const consultable = projet.statut === "ARCHIVE";
              const couverture =
                projet.couvertureMediaId === null
                  ? null
                  : (mediasParId.get(projet.couvertureMediaId) ?? null);

              return (
                <tr key={projet.id} className="align-middle">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="border-ligne bg-surface-2 block h-11 w-16 shrink-0 overflow-hidden rounded border">
                        {couverture ? (
                          <VignetteMedia media={couverture} />
                        ) : (
                          <span
                            className="flex size-full items-center justify-center"
                            aria-label={
                              projet.couvertureMediaId === null
                                ? "Sans couverture"
                                : "Couverture non consultable"
                            }
                          >
                            <ImageOff
                              aria-hidden="true"
                              className="text-encre-3 size-4"
                              strokeWidth={1.75}
                            />
                          </span>
                        )}
                      </span>

                      <span className="min-w-0">
                        {modifiable || consultable ? (
                          <Link
                            to={{
                              pathname: cheminAdmin(`/contenu/portfolio/${projet.id}`),
                              search: location.search,
                            }}
                            className="text-encre block truncate font-medium underline-offset-2 hover:underline focus-visible:underline"
                          >
                            {projet.titre}
                          </Link>
                        ) : (
                          <span className="text-encre block truncate font-medium">
                            {projet.titre}
                          </span>
                        )}
                        <span className="text-encre-3 block truncate font-mono text-xs">
                          /{projet.slug}
                        </span>
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-2.5">
                    <span className="text-encre block">
                      {section?.nom ?? "Section inconnue"}
                    </span>
                    <span className="text-encre-3 block text-xs">
                      {categorie?.nom ?? "Sans catégorie"}
                    </span>
                  </td>

                  <td className="px-4 py-2.5">
                    <span className="text-encre block">{projet.localisation}</span>
                    <span className="text-encre-3 block text-xs tabular-nums">
                      {projet.annee ?? "—"}
                    </span>
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                    {projet.galerie.length === 0
                      ? "—"
                      : `${projet.galerie.length} image${projet.galerie.length > 1 ? "s" : ""}`}
                  </td>

                  <td className="px-4 py-2.5">
                    <BadgeStatut statut={projet.statut} />
                  </td>

                  <td className="text-encre-2 px-4 py-2.5 tabular-nums">
                    {formatDate(projet.misAJourLe)}
                  </td>

                  {colonneActions ? (
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        {consultable ? (
                          <Bouton
                            variante="discret"
                            taille="petit"
                            onClick={() =>
                              naviguer({
                                pathname: cheminAdmin(`/contenu/portfolio/${projet.id}`),
                                search: location.search,
                              })
                            }
                            aria-label={`Consulter « ${projet.titre} »`}
                          >
                            Consulter
                          </Bouton>
                        ) : (
                          <>
                            {modifiable ? (
                              <Bouton
                                variante="discret"
                                taille="petit"
                                onClick={() =>
                                  naviguer({
                                    pathname: cheminAdmin(`/contenu/portfolio/${projet.id}`),
                                    search: location.search,
                                  })
                                }
                                aria-label={`Modifier « ${projet.titre} »`}
                              >
                                Modifier
                              </Bouton>
                            ) : null}
                            <ActionsProjet
                              projet={projet}
                              capacites={capacites}
                              actions={actions}
                            />
                          </>
                        )}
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

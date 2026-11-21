import { ImageOff } from "lucide-react";

import type { ReactNode } from "react";

import { Badge, BadgeStatut, Bouton, Panneau } from "@/components/ui";
import { LIBELLES_TYPE_CONTENU } from "@/domaine/contenu";
import { formatDate } from "@/lib/formatage";

import { VignetteMedia } from "@/features/medias/vignette-media";

import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { Contenu } from "@/schemas/contenu";
import type { MediaAsset } from "@/schemas/media";
import type { ProjetPortfolio } from "@/schemas/portfolio";

/**
 * Fiche en lecture seule d'un projet archivé.
 *
 * Un archivage doux ne doit pas rendre le travail illisible : le projet reste
 * consultable avec son récit, ses images, ses contenus associés et ses dates.
 * Ce qui disparaît, c'est le geste — aucun champ, aucun bouton de publication,
 * aucune promesse de restauration. Un écran qui afficherait le formulaire
 * désactivé laisserait croire qu'une permission manque, alors que c'est le
 * statut qui ferme l'édition.
 */
export interface FicheProjetArchiveeProps {
  projet: ProjetPortfolio;
  references: ReferencesEditoriales;
  medias: readonly MediaAsset[];
  contenus: readonly Contenu[];
  onRetour: () => void;
}

export function FicheProjetArchivee({
  projet,
  references,
  medias,
  contenus,
  onRetour,
}: FicheProjetArchiveeProps) {
  const mediasParId = new Map(medias.map((media) => [media.id, media]));
  const contenusParId = new Map(contenus.map((contenu) => [contenu.id, contenu]));

  const section = references.sectionsParId.get(projet.sectionId);
  const categorie =
    projet.categorieId === null
      ? null
      : (references.categoriesParId.get(projet.categorieId) ?? null);
  const couverture =
    projet.couvertureMediaId === null
      ? null
      : (mediasParId.get(projet.couvertureMediaId) ?? null);
  const galerie = projet.galerie
    .map((mediaId) => mediasParId.get(mediaId))
    .filter((media): media is MediaAsset => media !== undefined);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panneau titre="Récit">
            <div className="flex flex-col gap-4 p-4">
              <p className="text-encre text-sm leading-relaxed text-pretty">{projet.resume}</p>

              {projet.description !== null ? (
                <p className="text-encre-2 text-sm leading-relaxed whitespace-pre-line text-pretty">
                  {projet.description}
                </p>
              ) : null}

              <dl className="border-ligne grid gap-3 border-t pt-4 sm:grid-cols-2">
                <Fait libelle="Section">{section?.nom ?? "Section inconnue"}</Fait>
                <Fait libelle="Catégorie">{categorie?.nom ?? "Sans catégorie"}</Fait>
                <Fait libelle="Localisation">{projet.localisation}</Fait>
                <Fait libelle="Année">{projet.annee === null ? "—" : String(projet.annee)}</Fait>
                <Fait libelle="Surface">{projet.surface ?? "—"}</Fait>
                <Fait libelle="Adresse">
                  <span className="font-mono">/{projet.slug}</span>
                </Fait>
              </dl>
            </div>
          </Panneau>

          <Panneau titre="Galerie">
            <div className="p-4">
              {galerie.length === 0 ? (
                <p className="text-encre-3 text-sm">Aucune image dans la galerie.</p>
              ) : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {galerie.map((media, index) => (
                    <li
                      key={`${media.id}-${index}`}
                      className="border-ligne bg-surface-2 relative aspect-[4/3] overflow-hidden rounded-md border"
                    >
                      <VignetteMedia media={media} />
                      <span className="bg-surface/95 text-encre border-ligne absolute top-1.5 left-1.5 rounded border px-1.5 py-0.5 font-mono text-[0.6875rem] font-semibold tabular-nums">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Panneau>

          <Panneau titre="Contenus associés">
            <div className="p-4">
              {projet.contenusAssocies.length === 0 ? (
                <p className="text-encre-3 text-sm">Aucun contenu associé.</p>
              ) : (
                <ol className="flex flex-col gap-2">
                  {projet.contenusAssocies.map((contenuId, index) => {
                    const contenu = contenusParId.get(contenuId) ?? null;
                    const archive = contenu?.statut === "ARCHIVE";

                    return (
                      <li
                        key={contenuId}
                        className="border-ligne bg-surface flex items-start gap-2 rounded-md border px-2.5 py-2"
                      >
                        <span className="text-encre-3 mt-0.5 shrink-0 font-mono text-[0.6875rem] tabular-nums">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-encre truncate text-sm font-medium">
                            {contenu?.titre ?? "Contenu indisponible"}
                          </p>
                          <p className="text-encre-3 truncate text-xs">
                            {contenu === null
                              ? "Il a été supprimé ou n'est plus lisible."
                              : LIBELLES_TYPE_CONTENU[contenu.type]}
                          </p>
                        </div>
                        {archive ? <Badge ton="neutre">Archivé</Badge> : null}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          </Panneau>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <Panneau titre="Couverture" niveauTitre={3}>
            <div className="p-4">
              <div className="border-ligne bg-surface-2 relative aspect-[16/10] overflow-hidden rounded-md border">
                {couverture ? (
                  <VignetteMedia media={couverture} />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center gap-2 px-4 text-center">
                    <ImageOff
                      aria-hidden="true"
                      className="text-encre-3 size-5"
                      strokeWidth={1.75}
                    />
                    <p className="text-encre-2 text-xs font-medium">
                      {projet.couvertureMediaId === null
                        ? "Sans couverture"
                        : "Couverture non consultable"}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Panneau>

          <Panneau titre="Dates" niveauTitre={3}>
            <dl className="flex flex-col gap-2 p-4">
              <Fait libelle="Créé le">{formatDate(projet.creeLe)}</Fait>
              <Fait libelle="Publié le">{formatDate(projet.publieLe)}</Fait>
              <Fait libelle="Modifié le">{formatDate(projet.misAJourLe)}</Fait>
              <Fait libelle="Archivé le">{formatDate(projet.supprimeLe)}</Fait>
            </dl>
          </Panneau>

          <Panneau titre="Statut" niveauTitre={3}>
            <div className="flex flex-col gap-2 p-4">
              <BadgeStatut statut={projet.statut} />
              <p className="text-encre-2 text-xs leading-snug text-pretty">
                Un projet archivé ne se modifie plus et ne se publie plus. Aucune restauration
                n'est proposée dans cette version.
              </p>
            </div>
          </Panneau>
        </aside>
      </div>

      <div className="border-ligne flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="text-encre-3 text-xs text-pretty">
          Cette fiche est en lecture seule. Elle reste accessible depuis la liste en filtrant sur
          les archivés.
        </p>
        <Bouton variante="secondaire" onClick={onRetour}>
          Retour aux projets
        </Bouton>
      </div>
    </div>
  );
}

function Fait({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-encre-3 text-[0.6875rem] font-semibold tracking-wide uppercase">
        {libelle}
      </dt>
      <dd className="text-encre text-sm">{children}</dd>
    </div>
  );
}

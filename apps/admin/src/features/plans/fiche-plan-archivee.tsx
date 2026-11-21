import { FileText, ImageOff } from "lucide-react";

import type { ReactNode } from "react";

import { BadgeStatut, Bouton, Panneau } from "@/components/ui";
import { LIBELLES_TYPES_BATIMENT } from "@/domaine/plan";
import { VignetteMedia } from "@/features/medias/vignette-media";
import { formatDate, formatFcfa, VALEUR_ABSENTE } from "@/lib/formatage";

import type { MediaAsset } from "@/schemas/media";
import type { Plan } from "@/schemas/plan";

/**
 * Fiche en lecture seule d'un plan archivé.
 *
 * Un archivage doux ne doit pas rendre le travail illisible : le plan reste
 * consultable avec sa référence, son prix, ses mesures, son récit, son fichier
 * et ses images. Ce qui disparaît, c'est le geste — aucun champ, aucun bouton
 * de publication, aucune promesse de restauration. Un écran qui afficherait le
 * formulaire désactivé laisserait croire qu'une permission manque, alors que
 * c'est le statut qui ferme l'édition.
 */
export interface FichePlanArchiveeProps {
  plan: Plan;
  medias: readonly MediaAsset[];
  onRetour: () => void;
}

export function FichePlanArchivee({ plan, medias, onRetour }: FichePlanArchiveeProps) {
  const mediasParId = new Map(medias.map((media) => [media.id, media]));
  const couverture =
    plan.couvertureMediaId === null
      ? null
      : (mediasParId.get(plan.couvertureMediaId) ?? null);
  const fichier =
    plan.fichierMediaId === null ? null : (mediasParId.get(plan.fichierMediaId) ?? null);
  const galerie = plan.galerie
    .map((mediaId) => mediasParId.get(mediaId))
    .filter((media): media is MediaAsset => media !== undefined);

  return (
    <div className="flex flex-col gap-4">
      {/* Une fiche commence par le nom de ce qu'elle montre : l'opérateur doit
          savoir de quel plan il lit l'état avant toute autre information. */}
      <div className="flex flex-col gap-1">
        <h2 className="text-encre text-lg leading-tight font-semibold tracking-tight">
          {plan.titre}
        </h2>
        <p className="text-encre-2 text-sm text-pretty">
          {`Plan archivé le ${formatDate(plan.supprimeLe)}. La fiche reste consultable, mais elle n'est plus publiable.`}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panneau titre="Fiche technique">
            <div className="flex flex-col gap-4 p-4">
              {plan.description !== null ? (
                <p className="text-encre-2 text-sm leading-relaxed whitespace-pre-line text-pretty">
                  {plan.description}
                </p>
              ) : null}

              <dl className="border-ligne grid gap-3 border-t pt-4 sm:grid-cols-2">
                <Fait libelle="Référence">
                  <span className="font-mono">{plan.reference}</span>
                </Fait>
                <Fait libelle="Type">{LIBELLES_TYPES_BATIMENT[plan.typeBatiment]}</Fait>
                <Fait libelle="Prix">{formatFcfa(plan.prixFcfa)}</Fait>
                <Fait libelle="Surface">
                  {plan.superficieM2 === null ? VALEUR_ABSENTE : `${plan.superficieM2} m²`}
                </Fait>
                <Fait libelle="Niveaux">
                  {plan.nbNiveaux === null ? VALEUR_ABSENTE : `${plan.nbNiveaux} niveaux`}
                </Fait>
                <Fait libelle="Chambres">
                  {plan.nbChambres === null ? VALEUR_ABSENTE : `${plan.nbChambres} chambres`}
                </Fait>
                <Fait libelle="Salles de bain">
                  {plan.nbSallesDeBain === null
                    ? VALEUR_ABSENTE
                    : `${plan.nbSallesDeBain} salles de bain`}
                </Fait>
                <Fait libelle="Ventes">{String(plan.nbVentes)}</Fait>
              </dl>
            </div>
          </Panneau>

          <Panneau titre="Caractéristiques">
            <div className="p-4">
              {plan.caracteristiques.length === 0 ? (
                <p className="text-encre-3 text-sm">Aucune caractéristique renseignée.</p>
              ) : (
                <ul className="flex list-disc flex-col gap-1 pl-4">
                  {plan.caracteristiques.map((caracteristique) => (
                    <li key={caracteristique} className="text-encre text-sm text-pretty">
                      {caracteristique}
                    </li>
                  ))}
                </ul>
              )}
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
                      {plan.couvertureMediaId === null
                        ? "Sans couverture"
                        : "Couverture non consultable"}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Panneau>

          <Panneau titre="Fichier complet" niveauTitre={3}>
            <div className="flex items-start gap-2 p-4">
              <FileText
                aria-hidden="true"
                className="text-encre-3 mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
              />
              <p className="text-encre min-w-0 truncate text-sm">
                {fichier?.nomFichier ?? "Aucun fichier complet"}
              </p>
            </div>
          </Panneau>

          <Panneau titre="Dates" niveauTitre={3}>
            <dl className="flex flex-col gap-2 p-4">
              <Fait libelle="Créé le">{formatDate(plan.creeLe)}</Fait>
              <Fait libelle="Publié le">{formatDate(plan.publieLe)}</Fait>
              <Fait libelle="Modifié le">{formatDate(plan.misAJourLe)}</Fait>
              <Fait libelle="Archivé le">{formatDate(plan.supprimeLe)}</Fait>
            </dl>
          </Panneau>

          <Panneau titre="Statut" niveauTitre={3}>
            <div className="flex flex-col gap-2 p-4">
              <BadgeStatut statut={plan.statut} />
              <p className="text-encre-2 text-xs leading-snug text-pretty">
                Un plan archivé ne se modifie plus et ne se publie plus. Aucune restauration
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
          Retour aux plans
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

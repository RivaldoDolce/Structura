import { FileText, ImageOff } from "lucide-react";

import type { ReactNode } from "react";

import { BadgeStatut, Bouton, Panneau } from "@/components/ui";
import { VignetteMedia } from "@/features/medias/vignette-media";
import { formatDate, formatFcfa, VALEUR_ABSENTE } from "@/lib/formatage";

import type { MediaAsset } from "@/schemas/media";
import type { BienImmobilier } from "@/schemas/immobilier";

/**
 * Fiche en lecture seule d'un bien archivé.
 *
 * L'archivage est doux : le bien reste consultable avec sa référence, son
 * prix, ses mesures, son récit, sa couverture, sa galerie et ses documents.
 * Ce qui disparaît, c'est le geste — aucun champ, aucun bouton de publication,
 * aucune promesse de restauration. Afficher le formulaire désactivé laisserait
 * croire qu'une permission manque alors que c'est le statut qui ferme l'édition.
 */
export interface FicheBienArchiveeProps {
  bien: BienImmobilier;
  medias: readonly MediaAsset[];
  onRetour: () => void;
}

export function FicheBienArchivee({
  bien,
  medias,
  onRetour,
}: FicheBienArchiveeProps) {
  const mediasParId = new Map(medias.map((media) => [media.id, media]));
  const couverture =
    bien.couvertureMediaId === null
      ? null
      : (mediasParId.get(bien.couvertureMediaId) ?? null);
  const galerie = bien.galerie
    .map((mediaId) => mediasParId.get(mediaId))
    .filter((media): media is MediaAsset => media !== undefined);
  const documents = bien.documentsJuridiques
    .map((mediaId) => mediasParId.get(mediaId))
    .filter((media): media is MediaAsset => media !== undefined);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-encre text-lg leading-tight font-semibold tracking-tight">
            {bien.titre}
          </h2>
          <BadgeStatut statut={bien.statut} />
        </div>
        <p className="text-encre-2 text-sm text-pretty">
          {`Bien archivé le ${formatDate(bien.supprimeLe)}. La fiche reste consultable, mais elle n'est plus publiable.`}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panneau titre="Fiche du bien">
            <div className="flex flex-col gap-4 p-4">
              {bien.description !== null ? (
                <p className="text-encre-2 text-sm leading-relaxed whitespace-pre-line text-pretty">
                  {bien.description}
                </p>
              ) : null}

              <dl className="border-ligne grid gap-3 border-t pt-4 sm:grid-cols-2">
                <Fait libelle="Référence">
                  <span className="font-mono">{bien.reference}</span>
                </Fait>
                <Fait libelle="Transaction">
                  {bien.typeTransaction === "VENTE" ? "À vendre" : "À louer"}
                </Fait>
                <Fait libelle="Localisation">{bien.localisation}</Fait>
                <Fait libelle="Quartier">{bien.quartier ?? VALEUR_ABSENTE}</Fait>
                <Fait libelle="Prix">{formatFcfa(bien.prixFcfa)}</Fait>
                <Fait libelle="Surface">
                  {bien.surfaceM2 === null ? VALEUR_ABSENTE : `${bien.surfaceM2} m²`}
                </Fait>
                <Fait libelle="Pièces">
                  {bien.nbPieces === null ? VALEUR_ABSENTE : String(bien.nbPieces)}
                </Fait>
                <Fait libelle="Chambres">
                  {bien.nbChambres === null ? VALEUR_ABSENTE : String(bien.nbChambres)}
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

          <Panneau titre="Documents juridiques">
            <div className="p-4">
              {documents.length === 0 ? (
                <p className="text-encre-3 text-sm">Aucun document juridique.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {documents.map((media) => (
                    <li key={media.id} className="flex items-start gap-2">
                      <FileText
                        aria-hidden="true"
                        className="text-encre-3 mt-0.5 size-4 shrink-0"
                        strokeWidth={1.75}
                      />
                      <p className="text-encre min-w-0 truncate text-sm">
                        {media.nomFichier}
                      </p>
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
                      {bien.couvertureMediaId === null
                        ? "Sans couverture"
                        : "Couverture non consultable"}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Panneau>

          <Panneau titre="Retour" niveauTitre={3}>
            <div className="p-4">
              <Bouton variante="secondaire" onClick={onRetour}>
                Retour aux biens
              </Bouton>
            </div>
          </Panneau>
        </aside>
      </div>
    </div>
  );
}

function Fait({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-encre-3 text-xs font-semibold tracking-wide uppercase">
        {libelle}
      </dt>
      <dd className="text-encre text-sm">{children}</dd>
    </div>
  );
}

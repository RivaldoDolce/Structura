import { Archive, Pencil } from "lucide-react";

import { Badge, Bouton } from "@/components/ui";
import { etiquetteFormat, estArchive, formatOctets, formatPointFocal } from "@/domaine/media";

import { VignetteMedia, dimensionsAffichees } from "./vignette-media";

import type { CapacitesMedias } from "./capacites";
import type { MediaAsset } from "@/schemas/media";

/**
 * Carte d'un actif de la médiathèque.
 *
 * La carte est une **fiche**, pas une vignette : l'opérateur compare des
 * fichiers, il ne les regarde pas seulement. D'où cet ordre — image, nom,
 * format, dimensions, poids, rangement — qui permet de juger sans cliquer, et
 * la présence écrite du texte alternatif, l'information la plus rare et la plus
 * coûteuse à retrouver ailleurs.
 *
 * Elle n'offre jamais une action que le service refuserait : un média encore
 * utilisé ne s'archive pas, donc le bouton n'existe pas — la carte dit plutôt
 * combien d'emplacements en dépendent, contenus et projets confondus.
 */
export interface CarteMediaProps {
  media: MediaAsset;
  capacites: CapacitesMedias;
  onModifier: (media: MediaAsset) => void;
  onArchiver: (media: MediaAsset) => void;
}

export function CarteMedia({ media, capacites, onModifier, onArchiver }: CarteMediaProps) {
  const archive = estArchive(media);
  const nom = media.titre ?? media.nomFichier;
  const archivable = capacites.archiver && media.nbUtilisations === 0 && !archive;

  return (
    <article
      aria-label={nom}
      className="border-ligne bg-surface flex flex-col overflow-hidden rounded-lg border transition-colors duration-150 hover:border-bordure"
    >
      <div className="bg-surface-2 relative aspect-4/3 overflow-hidden">
        <VignetteMedia media={media} />

        <div className="absolute top-1.5 left-1.5 flex flex-wrap gap-1">
          <Badge>{etiquetteFormat(media.mimeType)}</Badge>
          {archive ? <Badge ton="neutre">Archivé</Badge> : null}
        </div>

        {media.nbUtilisations > 0 ? (
          <span className="absolute top-1.5 right-1.5">
            <Badge ton="info">Utilisé {media.nbUtilisations} fois</Badge>
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 px-3 py-2.5">
        <div className="min-w-0">
          <h3 className="text-encre truncate text-sm font-semibold tracking-tight">{nom}</h3>
          {media.titre !== null ? (
            <p className="text-encre-3 truncate font-mono text-[0.6875rem]">{media.nomFichier}</p>
          ) : null}
        </div>

        {/* Chaque mesure est sa propre valeur : un lecteur d'écran les annonce
            l'une après l'autre, au lieu d'une ligne où « · » se lit « point ». */}
        <p className="text-encre-2 font-mono text-[0.6875rem] tabular-nums">
          <span>{dimensionsAffichees(media)}</span>
          <span aria-hidden="true"> · </span>
          <span>{formatOctets(media.tailleOctets)}</span>
        </p>

        {media.altText !== null ? (
          <p className="text-encre-2 line-clamp-2 text-xs leading-snug text-pretty">
            {media.altText}
          </p>
        ) : null}

        {media.pointFocalX !== null && media.pointFocalY !== null ? (
          <p className="text-encre-3 font-mono text-[0.6875rem] tabular-nums">
            Point focal {formatPointFocal(media.pointFocalX)} × {formatPointFocal(media.pointFocalY)}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="text-encre-3 truncate font-mono text-[0.6875rem]">
            {media.dossier ?? "Racine"}
          </span>

          {!archive ? (
            <div className="flex shrink-0 items-center gap-0.5">
              {capacites.modifier ? (
                <Bouton
                  variante="discret"
                  taille="petit"
                  icone={<Pencil className="size-3.5" strokeWidth={1.75} />}
                  onClick={() => onModifier(media)}
                >
                  Modifier
                </Bouton>
              ) : null}

              {archivable ? (
                <Bouton
                  variante="discret"
                  taille="petit"
                  icone={<Archive className="size-3.5" strokeWidth={1.75} />}
                  onClick={() => onArchiver(media)}
                >
                  Archiver
                </Bouton>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
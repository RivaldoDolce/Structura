import { CarteMedia } from "./carte-media";

import type { CapacitesMedias } from "./capacites";
import type { MediaAsset } from "@/schemas/media";

/**
 * Grille des actifs.
 *
 * Une grille de vignettes, dense et à colonnes égales : l'opérateur compare des
 * fichiers d'un coup d'œil, il ne les lit pas un par un. La liste garde son
 * ordre d'import — une grille qui se réordonne à chaque visite l'obligerait à
 * relire toute la page (M10).
 *
 * Le rôle `list` est posé explicitement : la mise en grille retire la sémantique
 * de liste à une `<ul>` dans plusieurs navigateurs, et une collection de fiches
 * doit rester annoncable comme telle.
 */
export interface GrilleMediasProps {
  medias: readonly MediaAsset[];
  capacites: CapacitesMedias;
  onModifier: (media: MediaAsset) => void;
  onArchiver: (media: MediaAsset) => void;
}

export function GrilleMedias({ medias, capacites, onModifier, onArchiver }: GrilleMediasProps) {
  return (
    <ul
      role="list"
      className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3"
    >
      {medias.map((media) => (
        <li key={media.id}>
          <CarteMedia
            media={media}
            capacites={capacites}
            onModifier={onModifier}
            onArchiver={onArchiver}
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * Squelettes calés sur la grille finale.
 *
 * Un anneau au centre ferait disparaître la structure ; ici, l'interface garde
 * exactement la forme qu'elle aura une fois chargée, et la lecture de la page ne
 * reprend pas sa place.
 */
export function SqueletteGrille() {
  return (
    <ul
      aria-hidden="true"
      className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3"
    >
      {Array.from({ length: 8 }, (_, rang) => (
        <li key={rang} className="border-ligne bg-surface flex flex-col gap-2 rounded-lg border p-2">
          <div className="bg-surface-2 aspect-4/3 animate-pulse rounded-md" />
          <div className="bg-surface-2 h-3 w-2/3 animate-pulse rounded" />
          <div className="bg-surface-2 h-3 w-1/3 animate-pulse rounded" />
        </li>
      ))}
    </ul>
  );
}
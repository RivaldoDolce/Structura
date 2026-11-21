import { FileText, ImageOff } from "lucide-react";

import { natureDe } from "@/domaine/media";
import { VALEUR_ABSENTE } from "@/lib/formatage";
import { cn } from "@/lib/cn";

import type { MediaAsset } from "@/schemas/media";

/**
 * Vignette d'un actif : la photo, ou sa fiche technique.
 *
 * Une image sans URL servie n'a pas de vignette : afficher un cadre vide ou une
 * image d'emprunt ferait croire à un fichier présent. Le magasin ne stocke
 * rien — la vignette le dit donc en toutes lettres, plutôt que de faire croire
 * à un fichier que personne n'a gardé.
 *
 * Un document n'a pas d'aperçu par nature (§7) : sa fiche technique n'est pas
 * une absence, c'est sa présentation. Les mesures restent celles du fichier —
 * dimensions réelles ou tiret cadratin, jamais un nombre inventé.
 */
export interface VignetteMediaProps {
  media: MediaAsset;
  className?: string;
}

/** Dimensions affichées d'un actif, ou « — » quand le fichier n'en a pas. */
export function dimensionsAffichees(media: MediaAsset): string {
  return media.largeur === null || media.hauteur === null
    ? VALEUR_ABSENTE
    : `${media.largeur} × ${media.hauteur}`;
}

export function VignetteMedia({ media, className }: VignetteMediaProps) {
  const image = natureDe(media.mimeType) === "image";

  if (image && media.publicUrl !== null) {
    return (
      <img
        src={media.publicUrl}
        alt={media.altText ?? ""}
        loading="lazy"
        decoding="async"
        className={cn("bg-surface-2 size-full object-cover", className)}
      />
    );
  }

  return (
    <div
      className={cn(
        "border-ligne bg-surface-2 flex size-full flex-col items-center justify-center gap-1.5 px-3 text-center",
        className
      )}
    >
      {image ? (
        <ImageOff aria-hidden="true" className="text-encre-3 size-5" strokeWidth={1.75} />
      ) : (
        <FileText aria-hidden="true" className="text-encre-3 size-5" strokeWidth={1.75} />
      )}

      <span className="text-encre-3 text-[0.6875rem] leading-tight text-pretty">
        {image ? "Aperçu non conservé" : "Sans aperçu : document à ouvrir"}
      </span>
    </div>
  );
}
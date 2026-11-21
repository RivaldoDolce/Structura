import { GALERIE_MAX } from "@/domaine/portfolio";
import { GalerieImages } from "@/features/medias/galerie-images";

import type { MediaAsset } from "@/schemas/media";

/**
 * Galerie ordonnée d'un projet de portfolio.
 *
 * Le geste — ajouter, monter, descendre, retirer — vit dans `GalerieImages`,
 * partagé avec le catalogue. Ce composant ne garde que le vocabulaire du
 * portfolio : douze images, et une phrase qui dit à quoi elles servent.
 */
export interface GalerieProjetProps {
  medias: readonly MediaAsset[];
  /** Couverture du projet : elle ne peut pas entrer dans la galerie. */
  couvertureId: string;
  valeurs: readonly string[];
  onChange: (valeurs: string[]) => void;
  /** Vrai si le rôle peut lire la médiathèque. */
  peutChoisir: boolean;
  /** Erreur de composition renvoyée par le domaine, s'il y en a une. */
  erreur?: string;
}

export function GalerieProjet({
  medias,
  couvertureId,
  valeurs,
  onChange,
  peutChoisir,
  erreur,
}: GalerieProjetProps) {
  return (
    <GalerieImages
      medias={medias}
      couvertureId={couvertureId}
      valeurs={valeurs}
      onChange={onChange}
      peutChoisir={peutChoisir}
      limite={GALERIE_MAX}
      descriptionVide="La galerie complète la couverture : elle montre le chantier, le détail ou le meuble sous un autre angle."
      erreur={erreur}
    />
  );
}

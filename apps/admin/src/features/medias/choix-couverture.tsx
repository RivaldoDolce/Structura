import { useState } from "react";

import { ImagePlus } from "lucide-react";

import { Bouton } from "@/components/ui";
import { VignetteMedia } from "./vignette-media";
import { SelecteurMedia } from "./selecteur-media";

import type { MediaAsset } from "@/schemas/media";

/**
 * Choix d'une couverture éditoriale.
 *
 * La couverture est facultative, et le composant le dit : un cadre en
 * pointillés n'est pas un manque, c'est un état légitime. L'image choisie est
 * montrée avec son nom réel et son alternative — jamais une vignette d'emprunt
 * — pour que l'opérateur sache exactement ce qu'il publie.
 *
 * Le même composant sert aux contenus et aux projets du portfolio : la
 * couverture est la même question dans les deux cas. `exclus` permet d'écarter
 * les images déjà prises par une galerie, sans dupliquer la logique de choix.
 */
export interface ChoixCouvertureProps {
  medias: readonly MediaAsset[];
  /** Identifiant du média choisi, ou chaîne vide. */
  valeur: string;
  onChange: (mediaId: string) => void;
  /** Vrai si le rôle peut lire la médiathèque. */
  peutChoisir: boolean;
  /** Images déjà utilisées ailleurs (galerie d'un projet), à ne pas proposer. */
  exclus?: readonly string[];
  /** Description du sélecteur, adaptée au domaine. */
  descriptionSelecteur?: string;
}

export function ChoixCouverture({
  medias,
  valeur,
  onChange,
  peutChoisir,
  exclus,
  descriptionSelecteur = "Seules les images prêtes de la médiathèque peuvent illustrer un contenu.",
}: ChoixCouvertureProps) {
  const [selecteurOuvert, setSelecteurOuvert] = useState(false);
  const selection = medias.find((media) => media.id === valeur) ?? null;

  return (
    <div>
      {selection ? (
        <div className="flex items-start gap-3">
          <span className="border-ligne bg-surface-2 block h-20 w-28 shrink-0 overflow-hidden rounded-md border">
            <VignetteMedia media={selection} />
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-encre truncate font-mono text-xs">{selection.nomFichier}</p>
            <p className="text-encre-2 mt-1 line-clamp-2 text-xs leading-snug text-pretty">
              {selection.titre ?? selection.altText ?? "Sans description"}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-1">
              {peutChoisir ? (
                <Bouton
                  variante="secondaire"
                  taille="petit"
                  onClick={() => setSelecteurOuvert(true)}
                >
                  Changer
                </Bouton>
              ) : null}
              <Bouton
                variante="discret"
                taille="petit"
                onClick={() => onChange("")}
                aria-label="Retirer la couverture"
              >
                Retirer
              </Bouton>
            </div>
          </div>
        </div>
      ) : (
        <div className="border-ligne bg-surface-2/60 flex flex-col items-start gap-2 rounded-md border border-dashed px-3 py-3">
          <div className="flex items-center gap-2">
            <ImagePlus aria-hidden="true" className="text-encre-3 size-4" strokeWidth={1.75} />
            <p className="text-encre text-sm font-medium">Aucune couverture</p>
          </div>
          <p className="text-encre-2 text-xs leading-snug text-pretty">
            Une image prête de la médiathèque illustre la carte publique. La couverture reste
            facultative.
          </p>

          {peutChoisir ? (
            <Bouton variante="secondaire" taille="petit" onClick={() => setSelecteurOuvert(true)}>
              Choisir une image
            </Bouton>
          ) : (
            <p className="text-encre-3 text-xs text-pretty">
              La médiathèque exige la permission de lecture : demandez-la à un administrateur.
            </p>
          )}
        </div>
      )}

      {selecteurOuvert ? (
        <SelecteurMedia
          medias={medias}
          selectionId={valeur === "" ? null : valeur}
          exclus={exclus}
          description={descriptionSelecteur}
          onChoisir={(media) => {
            onChange(media.id);
            setSelecteurOuvert(false);
          }}
          onFermer={() => setSelecteurOuvert(false)}
        />
      ) : null}
    </div>
  );
}

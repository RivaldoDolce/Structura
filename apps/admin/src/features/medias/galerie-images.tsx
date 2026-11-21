import { useState } from "react";

import { ArrowDown, ArrowUp, ImagePlus, X } from "lucide-react";

import { Bouton } from "@/components/ui";
import { SelecteurMedia } from "@/features/medias/selecteur-media";
import { VignetteMedia } from "@/features/medias/vignette-media";

import type { MediaAsset } from "@/schemas/media";

/**
 * Galerie ordonnée, partagée par le portfolio et le catalogue.
 *
 * Une galerie est une sélection, pas un album : elle borne son nombre d'images,
 * les range dans l'ordre où elles seront montrées et exclut la couverture, qui
 * a son propre emplacement. L'ordre se change au clavier, avec des boutons
 * nommés : un glisser-déposer seul exclurait les opérateurs qui naviguent au
 * clavier, et un ordre qu'on ne peut pas corriger est un ordre subi.
 *
 * La limite et la phrase d'absence viennent de l'appelant : douze images pour
 * un projet, douze pour un plan, mais un récit différent. Aucune règle de
 * domaine n'est réécrite ici.
 */
export interface GalerieImagesProps {
  medias: readonly MediaAsset[];
  /** Couverture de la fiche : elle ne peut pas entrer dans la galerie. */
  couvertureId: string;
  valeurs: readonly string[];
  onChange: (valeurs: string[]) => void;
  /** Vrai si le rôle peut lire la médiathèque. */
  peutChoisir: boolean;
  /** Nombre maximal d'images, décidé par le domaine appelant. */
  limite: number;
  /** Phrase qui explique à quoi sert une galerie dans ce domaine. */
  descriptionVide: string;
  /** Erreur de composition renvoyée par le domaine, s'il y en a une. */
  erreur?: string;
}

export function GalerieImages({
  medias,
  couvertureId,
  valeurs,
  onChange,
  peutChoisir,
  limite,
  descriptionVide,
  erreur,
}: GalerieImagesProps) {
  const [selecteurOuvert, setSelecteurOuvert] = useState(false);
  const mediasParId = new Map(medias.map((media) => [media.id, media]));
  const complet = valeurs.length >= limite;
  const exclus = [...(couvertureId === "" ? [] : [couvertureId]), ...valeurs];

  function retirer(index: number): void {
    onChange(valeurs.filter((_, rang) => rang !== index));
  }

  function deplacer(index: number, direction: -1 | 1): void {
    const cible = index + direction;
    if (cible < 0 || cible >= valeurs.length) {
      return;
    }

    const suivantes = [...valeurs];
    const [image] = suivantes.splice(index, 1);
    if (image !== undefined) {
      suivantes.splice(cible, 0, image);
    }
    onChange(suivantes);
  }

  return (
    <div className="flex flex-col gap-3">
      {/* L'explication du domaine reste visible, galerie vide ou non : un
          texte d'aide qui disparaît dès la première image ne sert plus. */}
      <p className="text-encre-2 text-xs leading-snug text-pretty">{descriptionVide}</p>

      {valeurs.length === 0 ? (
        <div className="border-ligne bg-surface-2/60 flex flex-col items-start gap-2 rounded-md border border-dashed px-3 py-3">
          <div className="flex items-center gap-2">
            <ImagePlus aria-hidden="true" className="text-encre-3 size-4" strokeWidth={1.75} />
            <p className="text-encre text-sm font-medium">Aucune image dans la galerie</p>
          </div>

          {peutChoisir ? (
            <Bouton variante="secondaire" taille="petit" onClick={() => setSelecteurOuvert(true)}>
              Ajouter une image
            </Bouton>
          ) : (
            <p className="text-encre-3 text-xs text-pretty">
              La médiathèque exige la permission de lecture : demandez-la à un administrateur.
            </p>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {valeurs.map((mediaId, index) => {
            const media = mediasParId.get(mediaId) ?? null;

            return (
              <li
                key={`${mediaId}-${index}`}
                className="border-ligne bg-surface overflow-hidden rounded-md border"
              >
                <div className="bg-surface-2 relative aspect-[4/3]">
                  {media ? (
                    <VignetteMedia media={media} />
                  ) : (
                    <span className="text-encre-3 flex size-full items-center justify-center px-2 text-center text-xs">
                      Image non consultable
                    </span>
                  )}
                  <span className="bg-surface/95 text-encre border-ligne absolute top-1.5 left-1.5 rounded border px-1.5 py-0.5 font-mono text-[0.6875rem] font-semibold tabular-nums">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="flex flex-col gap-2 px-2.5 py-2">
                  <p className="text-encre truncate font-mono text-[0.6875rem]">
                    {media?.nomFichier ?? "Média indisponible"}
                  </p>

                  <div className="flex items-center justify-end gap-1">
                    <Bouton
                      variante="discret"
                      taille="petit"
                      disabled={index === 0}
                      onClick={() => deplacer(index, -1)}
                      aria-label={`Monter l'image ${index + 1}`}
                    >
                      <ArrowUp aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                    </Bouton>
                    <Bouton
                      variante="discret"
                      taille="petit"
                      disabled={index === valeurs.length - 1}
                      onClick={() => deplacer(index, 1)}
                      aria-label={`Descendre l'image ${index + 1}`}
                    >
                      <ArrowDown aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                    </Bouton>
                    <Bouton
                      variante="discret"
                      taille="petit"
                      onClick={() => retirer(index)}
                      aria-label={`Retirer l'image ${index + 1}`}
                    >
                      <X aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                    </Bouton>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {valeurs.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-encre-2 text-xs tabular-nums">
            {`${valeurs.length} sur ${limite} images`}
          </p>
          {peutChoisir ? (
            <Bouton
              variante="secondaire"
              taille="petit"
              disabled={complet}
              title={complet ? `La galerie est limitée à ${limite} images.` : undefined}
              onClick={() => setSelecteurOuvert(true)}
            >
              Ajouter une image
            </Bouton>
          ) : null}
        </div>
      ) : null}

      {erreur ? <p className="text-danger text-xs leading-snug font-medium">{erreur}</p> : null}

      {selecteurOuvert ? (
        <SelecteurMedia
          medias={medias}
          selectionId={null}
          exclus={exclus}
          titre="Ajouter une image à la galerie"
          description="Seules les images prêtes de la médiathèque peuvent entrer dans une galerie. La couverture et les images déjà choisies ne sont pas proposées."
          messageVide="Aucune image disponible : toutes les images prêtes sont déjà utilisées ou la recherche ne correspond à rien."
          onChoisir={(media) => {
            if (!complet && !valeurs.includes(media.id) && media.id !== couvertureId) {
              onChange([...valeurs, media.id]);
            }
            setSelecteurOuvert(false);
          }}
          onFermer={() => setSelecteurOuvert(false)}
        />
      ) : null}
    </div>
  );
}

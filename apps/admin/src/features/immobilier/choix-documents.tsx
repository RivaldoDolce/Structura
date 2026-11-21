import { useState } from "react";

import { FilePlus2, FileText, X } from "lucide-react";

import { Bouton } from "@/components/ui";
import { etiquetteFormat, formatOctets } from "@/domaine/media";
import { SelecteurMedia } from "@/features/medias/selecteur-media";

import type { MediaAsset } from "@/schemas/media";

/**
 * Sélection des documents juridiques d'un bien.
 *
 * Contrairement au fichier complet d'un plan, un bien peut porter plusieurs
 * pièces : bail, titre foncier, diagnostics. Le composant conserve l'ordre de
 * saisie et laisse retirer une pièce sans toucher aux autres. Les documents
 * restent privés : ce sélecteur ne dit jamais qu'ils seront publiés avec
 * l'annonce.
 */
export interface ChoixDocumentsBienProps {
  medias: readonly MediaAsset[];
  /** Identifiants des documents retenus, dans l'ordre de saisie. */
  valeurs: readonly string[];
  onChange: (valeurs: string[]) => void;
  /** Vrai si le rôle peut lire la médiathèque. */
  peutChoisir: boolean;
  /** Nombre maximal de documents, décidé par le domaine. */
  limite: number;
  /** Erreur de composition renvoyée par le domaine, s'il y en a une. */
  erreur?: string;
}

export function ChoixDocumentsBien({
  medias,
  valeurs,
  onChange,
  peutChoisir,
  limite,
  erreur,
}: ChoixDocumentsBienProps) {
  const [selecteurOuvert, setSelecteurOuvert] = useState(false);
  const mediasParId = new Map(medias.map((media) => [media.id, media]));
  const complet = valeurs.length >= limite;

  function retirer(mediaId: string): void {
    onChange(valeurs.filter((id) => id !== mediaId));
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-encre-2 text-xs leading-snug text-pretty">
        Contrats de bail, titres fonciers, diagnostics : ces pièces restent
        privées. Elles ne sont jamais exposées automatiquement parce qu'un bien
        est publié.
      </p>

      {valeurs.length === 0 ? (
        <div className="border-ligne bg-surface-2/60 flex flex-col items-start gap-2 rounded-md border border-dashed px-3 py-3">
          <div className="flex items-center gap-2">
            <FilePlus2
              aria-hidden="true"
              className="text-encre-3 size-4"
              strokeWidth={1.75}
            />
            <p className="text-encre text-sm font-medium">Aucun document juridique</p>
          </div>
          <p className="text-encre-2 text-xs leading-snug text-pretty">
            La fiche peut être enregistrée sans pièce. Ajoutez-les quand le
            dossier est complet.
          </p>

          {peutChoisir ? (
            <Bouton
              variante="secondaire"
              taille="petit"
              onClick={() => setSelecteurOuvert(true)}
            >
              Choisir un document
            </Bouton>
          ) : (
            <p className="text-encre-3 text-xs text-pretty">
              La médiathèque exige la permission de lecture : demandez-la à un
              administrateur.
            </p>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {valeurs.map((mediaId) => {
            const media = mediasParId.get(mediaId);
            if (!media) {
              return null;
            }

            return (
              <li
                key={media.id}
                className="border-ligne flex items-start gap-3 rounded-md border px-3 py-2.5"
              >
                <span className="border-ligne bg-surface-2 flex size-10 shrink-0 items-center justify-center rounded-md border">
                  <FileText
                    aria-hidden="true"
                    className="text-encre-3 size-4"
                    strokeWidth={1.75}
                  />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-encre truncate font-mono text-xs">
                    {media.nomFichier}
                  </p>
                  <p className="text-encre-3 mt-0.5 text-xs tabular-nums">
                    {`${etiquetteFormat(media.mimeType)} · ${formatOctets(media.tailleOctets)}`}
                  </p>
                </div>

                <Bouton
                  variante="discret"
                  taille="petit"
                  aria-label={`Retirer ${media.nomFichier}`}
                  onClick={() => retirer(media.id)}
                >
                  <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
                </Bouton>
              </li>
            );
          })}
        </ul>
      )}

      {valeurs.length > 0 && peutChoisir ? (
        <Bouton
          variante="secondaire"
          taille="petit"
          disabled={complet}
          title={complet ? `Limite de ${limite} documents atteinte` : undefined}
          onClick={() => setSelecteurOuvert(true)}
        >
          Ajouter un document
        </Bouton>
      ) : null}

      {erreur !== undefined ? (
        <p className="text-danger text-xs leading-snug font-medium">{erreur}</p>
      ) : null}

      {selecteurOuvert ? (
        <SelecteurMedia
          medias={medias}
          selectionId={null}
          nature="document"
          exclus={valeurs}
          titre="Choisir un document juridique"
          description="Seuls les PDF prêts de la médiathèque peuvent servir de pièce juridique. Le document reste privé."
          onChoisir={(media) => {
            onChange([...valeurs, media.id]);
            setSelecteurOuvert(false);
          }}
          onFermer={() => setSelecteurOuvert(false)}
        />
      ) : null}
    </div>
  );
}

import { useState } from "react";

import { FilePlus2, FileText } from "lucide-react";

import { Bouton } from "@/components/ui";
import { etiquetteFormat, formatOctets } from "@/domaine/media";

import { SelecteurMedia } from "./selecteur-media";

import type { MediaAsset } from "@/schemas/media";

/**
 * Choix du fichier complet d'un plan.
 *
 * Le fichier est le livrable envoyé après paiement : il ne peut être qu'un
 * document prêt, jamais une image. Le composant nomme le fichier choisi avec
 * son titre réel et son poids — l'opérateur doit savoir exactement ce qui
 * partira — et laisse l'absence comme un état légitime : une fiche peut se
 * rédiger avant que le PDF définitif soit prêt.
 */
export interface ChoixDocumentProps {
  medias: readonly MediaAsset[];
  /** Identifiant du média choisi, ou chaîne vide. */
  valeur: string;
  onChange: (mediaId: string) => void;
  /** Vrai si le rôle peut lire la médiathèque. */
  peutChoisir: boolean;
}

export function ChoixDocument({ medias, valeur, onChange, peutChoisir }: ChoixDocumentProps) {
  const [selecteurOuvert, setSelecteurOuvert] = useState(false);
  const selection = medias.find((media) => media.id === valeur) ?? null;

  return (
    <div>
      {selection ? (
        <div className="flex items-start gap-3">
          <span className="border-ligne bg-surface-2 flex h-20 w-16 shrink-0 items-center justify-center rounded-md border">
            <FileText aria-hidden="true" className="text-encre-3 size-5" strokeWidth={1.75} />
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-encre truncate font-mono text-xs">{selection.nomFichier}</p>
            <p className="text-encre-2 mt-1 line-clamp-2 text-xs leading-snug text-pretty">
              {selection.titre ?? "Sans titre"}
            </p>
            <p className="text-encre-3 mt-0.5 text-xs tabular-nums">
              {`${etiquetteFormat(selection.mimeType)} · ${formatOctets(selection.tailleOctets)}`}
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
                aria-label="Retirer le fichier complet"
              >
                Retirer
              </Bouton>
            </div>
          </div>
        </div>
      ) : (
        <div className="border-ligne bg-surface-2/60 flex flex-col items-start gap-2 rounded-md border border-dashed px-3 py-3">
          <div className="flex items-center gap-2">
            <FilePlus2 aria-hidden="true" className="text-encre-3 size-4" strokeWidth={1.75} />
            <p className="text-encre text-sm font-medium">Aucun fichier complet</p>
          </div>
          <p className="text-encre-2 text-xs leading-snug text-pretty">
            Le PDF livré après paiement reste facultatif : la fiche peut exister sans lui, mais un
            plan vendu doit dire ce qu'il livre.
          </p>

          {peutChoisir ? (
            <Bouton variante="secondaire" taille="petit" onClick={() => setSelecteurOuvert(true)}>
              Choisir un PDF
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
          nature="document"
          titre="Choisir le fichier complet"
          description="Seuls les PDF prêts de la médiathèque peuvent être livrés comme fichier complet. Le document n'est pas montré au public avant paiement."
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

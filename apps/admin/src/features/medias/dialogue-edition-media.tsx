import { useState } from "react";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { Bouton, Champ, Zone } from "@/components/ui";
import { etiquetteFormat, formatOctets } from "@/domaine/media";

import { valeursDepuis, verifier } from "./valeurs-formulaire-media";

import type { ValeursMedia } from "./valeurs-formulaire-media";
import type { ChampEdition } from "@/domaine/media";
import type { MediaAsset, SaisieEditionMedia } from "@/schemas/media";

/**
 * Dialogue d'édition des métadonnées d'un média.
 *
 * Le fichier n'y est pas modifiable, et l'écran le montre tel qu'il est — nom,
 * format, dimensions, poids : des faits mesurés. Ce que l'opérateur décide est
 * éditorial : le titre qu'affichera le site, l'alternative que lira un lecteur
 * d'écran, la légende, le rangement, et le point focal.
 *
 * Le point focal est saisi en pourcentage et recentré d'un geste : « au centre »
 * est un cadrage légitime, pas une absence de réglage, et il ne doit pas
 * s'écrire « 50 / 50 » à chaque fois.
 */
export interface DialogueEditionMediaProps {
  media: MediaAsset;
  /** Dossiers déjà présents : des suggestions, jamais une liste fermée. */
  dossiers: readonly string[];
  /** Refus venue du service, affichée telle quelle au-dessus des champs. */
  erreur?: string | null;
  onEnregistrer: (media: MediaAsset, saisie: SaisieEditionMedia) => void;
  onFermer: () => void;
}

export function DialogueEditionMedia({
  media,
  dossiers,
  erreur = null,
  onEnregistrer,
  onFermer,
}: DialogueEditionMediaProps) {
  const [valeurs, setValeurs] = useState<ValeursMedia>(() => valeursDepuis(media));
  // Les erreurs gardent le vocabulaire du domaine (`pointFocal` et non
  // `pointFocalX`) : le formulaire ne réécrit pas la grammaire d'une règle.
  const [erreurs, setErreurs] = useState<Partial<Record<ChampEdition, string>>>({});

  function changer(champ: keyof ValeursMedia, valeur: string): void {
    setValeurs((precedentes) => ({ ...precedentes, [champ]: valeur }));
  }

  function soumettre(evenement: React.FormEvent): void {
    evenement.preventDefault();
    const verdict = verifier(valeurs, media);
    if (verdict.saisie === null) {
      setErreurs(verdict.erreurs);
      return;
    }
    setErreurs({});
    onEnregistrer(media, verdict.saisie);
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(ouvert) => {
        if (!ouvert) {
          onFermer();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="bg-overlay fixed inset-0 z-40" />
        <Dialog.Content className="border-ligne bg-surface shadow-panneau fixed top-1/2 left-1/2 z-50 flex max-h-[min(46rem,calc(100vh-2rem))] w-[min(34rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-lg border">
          <header className="border-ligne flex items-start justify-between gap-3 border-b px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-encre text-sm font-semibold tracking-tight">
                Métadonnées du média
              </Dialog.Title>
              <Dialog.Description className="text-encre-2 mt-1 font-mono text-xs tabular-nums text-pretty">
                {`${media.nomFichier} · ${etiquetteFormat(media.mimeType)} · ${dimensions(media)} · ${poids(media)}`}
              </Dialog.Description>
            </div>
            <Bouton
              variante="discret"
              taille="petit"
              onClick={onFermer}
              aria-label="Fermer le dialogue"
              className="shrink-0"
            >
              <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Bouton>
          </header>

          <form onSubmit={soumettre} className="flex min-h-0 flex-1 flex-col">
            {erreur !== null ? (
              <p
                role="alert"
                className="border-ligne bg-surface-2 text-danger border-b px-5 py-2.5 text-xs leading-snug font-medium text-pretty"
              >
                {erreur}
              </p>
            ) : null}

            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
              <Champ
                id="media-titre"
                label="Titre"
                value={valeurs.titre}
                placeholder="Console iroko"
                indice="Le nom que le site affichera. Peut rester vide."
                erreur={erreurs.titre}
                onChange={(evenement) => changer("titre", evenement.target.value)}
              />

              <Champ
                id="media-alt"
                label="Texte alternatif"
                obligatoire
                value={valeurs.altText}
                indice="Ce que montre l'image, pour un lecteur d'écran. Obligatoire pour une image."
                erreur={erreurs.altText}
                onChange={(evenement) => changer("altText", evenement.target.value)}
              />

              <Zone
                id="media-legende"
                label="Légende"
                rows={2}
                value={valeurs.legende}
                placeholder="Ce que la légende rappelle sous la photo."
                erreur={erreurs.legende}
                onChange={(evenement) => changer("legende", evenement.target.value)}
              />

              <Champ
                id="media-dossier"
                label="Dossier"
                list="dossiers-suggestions"
                value={valeurs.dossier}
                placeholder="atelier"
                indice="Rangement du média. Vide = racine de la bibliothèque."
                erreur={erreurs.dossier}
                onChange={(evenement) => changer("dossier", evenement.target.value)}
              />
              <datalist id="dossiers-suggestions" data-testid="dossiers-suggestions">
                {dossiers.map((dossier) => (
                  <option key={dossier} value={dossier} />
                ))}
              </datalist>

              <fieldset className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <legend className="text-encre text-sm font-medium">Point focal</legend>
                  <Bouton
                    variante="discret"
                    taille="petit"
                    onClick={() => {
                      setValeurs((precedentes) => ({
                        ...precedentes,
                        pointFocalX: "",
                        pointFocalY: "",
                      }));
                    }}
                  >
                    Recentrer le cadrage
                  </Bouton>
                </div>

                {/* Les deux axes partagent un seul message : une erreur par
                    champ répéterait « se pose sur les deux axes » deux fois. */}
                <div className="flex items-start gap-3">
                  <Champ
                    id="media-focal-x"
                    label="Point focal horizontal (%)"
                    type="number"
                    min={0}
                    max={100}
                    inputMode="numeric"
                    value={valeurs.pointFocalX}
                    className="w-32"
                    onChange={(evenement) => changer("pointFocalX", evenement.target.value)}
                  />
                  <Champ
                    id="media-focal-y"
                    label="Point focal vertical (%)"
                    type="number"
                    min={0}
                    max={100}
                    inputMode="numeric"
                    value={valeurs.pointFocalY}
                    className="w-32"
                    onChange={(evenement) => changer("pointFocalY", evenement.target.value)}
                  />
                </div>

                {erreurs.pointFocal ? (
                  <p className="text-danger text-xs font-medium">{erreurs.pointFocal}</p>
                ) : (
                  <p className="text-encre-3 text-xs leading-snug text-pretty">
                    Ce qui doit rester visible quand le site recadre l'image. Deux champs vides
                    signifient « au centre ».
                  </p>
                )}
              </fieldset>
            </div>

            <footer className="border-ligne flex items-center justify-end gap-2 border-t px-5 py-3">
              <Bouton variante="secondaire" onClick={onFermer}>
                Annuler
              </Bouton>
              <Bouton variante="primaire" type="submit">
                Enregistrer les métadonnées
              </Bouton>
            </footer>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function poids(media: MediaAsset): string {
  return formatOctets(media.tailleOctets);
}

function dimensions(media: MediaAsset): string {
  return media.largeur === null || media.hauteur === null
    ? "Sans dimension"
    : `${media.largeur} × ${media.hauteur}`;
}

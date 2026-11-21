import { useState } from "react";

import * as Dialog from "@radix-ui/react-dialog";
import { Search, X } from "lucide-react";

import { Bouton, Champ } from "@/components/ui";
import { normaliserComparaison } from "@/domaine/texte";

import { VignetteMedia } from "./vignette-media";

import type { MediaAsset } from "@/schemas/media";

/**
 * Sélecteur d'image de la médiathèque, réutilisable par tout écran éditorial.
 *
 * Il est monté à la demande et reçoit les médias déjà lus par l'écran : le
 * sélecteur ne fait aucune requête, donc il ne peut pas afficher une
 * bibliothèque différente de celle que l'opérateur vient de voir. Il ne
 * propose que des images prêtes — un PDF ne s'affiche pas comme une vignette,
 * et un média archivé n'est plus publiable.
 */
export interface SelecteurMediaProps {
  medias: readonly MediaAsset[];
  /** Image actuellement choisie, pour la marquer sans la choisir à nouveau. */
  selectionId: string | null;
  onChoisir: (media: MediaAsset) => void;
  onFermer: () => void;
  /** Images déjà prises ailleurs : le sélecteur ne les propose pas deux fois. */
  exclus?: readonly string[];
  /**
   * Nature de l'actif recherché : une image éditoriale, ou le PDF livrable
   * d'un plan. Le sélecteur ne mélange jamais les deux.
   */
  nature?: "image" | "document";
  /** Titre de la fenêtre, adapté à l'emplacement (« couverture », « galerie »). */
  titre?: string;
  /** Description de la fenêtre, adaptée au domaine. */
  description?: string;
  /** Message affiché quand aucune image ne correspond. */
  messageVide?: string;
}

export function SelecteurMedia({
  medias,
  selectionId,
  onChoisir,
  onFermer,
  exclus = [],
  nature = "image",
  titre,
  description,
  messageVide,
}: SelecteurMediaProps) {
  const [recherche, setRecherche] = useState("");

  const document = nature === "document";
  const actifs = medias.filter(
    (media) =>
      media.statut === "READY" &&
      (document ? media.mimeType === "application/pdf" : media.mimeType.startsWith("image/")) &&
      !exclus.includes(media.id)
  );
  const terme = normaliserComparaison(recherche.trim());
  const visibles =
    terme.length === 0
      ? actifs
      : actifs.filter((media) =>
          [media.nomFichier, media.titre, media.altText].some(
            (champ) => champ !== null && normaliserComparaison(champ).includes(terme)
          )
        );

  const titreAffiche = titre ?? (document ? "Choisir un fichier complet" : "Choisir une couverture");
  const descriptionAffichee =
    description ??
    (document
      ? "Seuls les PDF prêts de la médiathèque peuvent être livrés comme fichier complet."
      : "Seules les images prêtes de la médiathèque peuvent illustrer un contenu.");
  const messageAffiche =
    messageVide ??
    (document
      ? "Aucun PDF ne correspond à cette recherche. Importez un document depuis la médiathèque pour le livrer comme fichier complet."
      : "Aucune image ne correspond à cette recherche. Importez une image depuis la médiathèque pour l'utiliser comme couverture.");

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
        <Dialog.Content className="border-ligne bg-surface shadow-panneau fixed top-1/2 left-1/2 z-50 flex max-h-[min(44rem,calc(100vh-2rem))] w-[min(52rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-lg border">
          <header className="border-ligne flex items-start justify-between gap-3 border-b px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-encre text-sm font-semibold tracking-tight">
                {titreAffiche}
              </Dialog.Title>
              <Dialog.Description className="text-encre-2 mt-1 text-xs leading-snug text-pretty">
                {descriptionAffichee}
              </Dialog.Description>
            </div>
            <Bouton
              variante="discret"
              taille="petit"
              onClick={onFermer}
              aria-label="Fermer le sélecteur"
              className="shrink-0"
            >
              <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Bouton>
          </header>

          <div className="border-ligne border-b px-5 py-3">
            <Champ
              id="selecteur-media-recherche"
              label={document ? "Rechercher un document" : "Rechercher une image"}
              type="search"
              value={recherche}
              placeholder="Nom du fichier, titre, texte alternatif…"
              onChange={(evenement) => setRecherche(evenement.target.value)}
            />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            {visibles.length === 0 ? (
              <p className="text-encre-2 py-10 text-center text-sm text-pretty">
                {messageAffiche}
              </p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {visibles.map((media) => {
                  const choisie = media.id === selectionId;
                  return (
                    <li key={media.id}>
                      <button
                        type="button"
                        aria-pressed={choisie}
                        aria-label={`Choisir « ${media.nomFichier} »`}
                        onClick={() => onChoisir(media)}
                        className="group border-ligne bg-surface hover:border-bordure focus-visible:ring-accent w-full overflow-hidden rounded-md border text-left transition-colors focus-visible:ring-2 focus-visible:outline-none aria-pressed:border-accent aria-pressed:ring-1 aria-pressed:ring-accent"
                      >
                        <span className="bg-surface-2 block aspect-[4/3] overflow-hidden">
                          <VignetteMedia
                            media={media}
                            className="transition-transform duration-200 group-hover:scale-[1.02]"
                          />
                        </span>
                        <span className="block px-2.5 py-2">
                          <span className="text-encre block truncate font-mono text-[0.6875rem]">
                            {media.nomFichier}
                          </span>
                          <span className="text-encre-2 mt-0.5 block truncate text-xs">
                            {media.titre ?? media.altText ?? "Sans titre"}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <footer className="border-ligne bg-surface-2 flex items-center justify-between gap-3 border-t px-5 py-3">
            <p className="text-encre-2 flex items-center gap-1.5 text-xs tabular-nums">
              <Search aria-hidden="true" className="text-encre-3 size-3.5" strokeWidth={1.75} />
              {`${visibles.length} ${document ? "document" : "image"}${
                visibles.length > 1 ? "s" : ""
              } sur ${actifs.length}`}
            </p>
            <Bouton variante="secondaire" taille="petit" onClick={onFermer}>
              Annuler
            </Bouton>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

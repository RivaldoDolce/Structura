import { useState } from "react";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { Bouton, Champ } from "@/components/ui";
import {
  BORNES_AVANCEMENT,
  LIBELLES_PHASES_CHANTIER,
  raisonRefusAvancement,
} from "@/domaine/chantiers";

import type { PhaseChantier } from "@/domaine/chantiers";

/**
 * Mise à jour de l’avancement dans la phase courante.
 *
 * La borne n’est pas un conseil : le domaine refuse une valeur hors phase. La
 * phase se change par ses propres boutons, ce qui évite de faire croire qu’un
 * pourcentage suffit à franchir une étape.
 */
export interface DialogueAvancementProps {
  phase: PhaseChantier;
  avancementActuel: number;
  onConfirmer: (pourcentage: number) => void;
  onFermer: () => void;
}

export function DialogueAvancement({
  phase,
  avancementActuel,
  onConfirmer,
  onFermer,
}: DialogueAvancementProps) {
  const [valeur, setValeur] = useState(String(avancementActuel));
  const [erreur, setErreur] = useState<string | undefined>();
  const bornes = BORNES_AVANCEMENT[phase];

  function soumettre(evenement: React.FormEvent): void {
    evenement.preventDefault();
    const nombre = Number(valeur);
    if (valeur.trim().length === 0 || !Number.isFinite(nombre)) {
      setErreur("Saisissez un pourcentage.");
      return;
    }

    const refus = raisonRefusAvancement(phase, nombre);
    if (refus !== null) {
      setErreur(refus);
      return;
    }

    setErreur(undefined);
    onConfirmer(nombre);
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
        <Dialog.Content className="border-ligne bg-surface shadow-panneau fixed top-1/2 left-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border">
          <header className="border-ligne flex items-start justify-between gap-3 border-b px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-encre text-sm font-semibold tracking-tight">
                Avancement du chantier
              </Dialog.Title>
              <Dialog.Description className="text-encre-2 mt-1 text-xs leading-snug text-pretty">
                {`Phase ${LIBELLES_PHASES_CHANTIER[phase].toLowerCase()} : de ${bornes.min} à ${bornes.max} %.`}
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

          <form onSubmit={soumettre} noValidate>
            <div className="px-5 py-4">
              <Champ
                id="avancement-pourcentage"
                label="Pourcentage d’avancement"
                type="number"
                inputMode="numeric"
                min={bornes.min}
                max={bornes.max}
                step={1}
                obligatoire
                value={valeur}
                erreur={erreur}
                onChange={(evenement) => setValeur(evenement.target.value)}
              />
            </div>

            <footer className="border-ligne flex items-center justify-end gap-2 border-t px-5 py-3">
              <Bouton variante="secondaire" onClick={onFermer}>
                Annuler
              </Bouton>
              <Bouton variante="primaire" type="submit">
                Mettre à jour
              </Bouton>
            </footer>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

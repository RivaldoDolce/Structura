import { useState } from "react";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { Bouton, Champ, Zone } from "@/components/ui";
import { erreursSaisieJournal } from "@/domaine/chantiers";

import type { ErreursSaisieJournal } from "@/domaine/chantiers";
import type { SaisieJournal } from "@/schemas/chantier";

/**
 * Ajout d’une entrée au journal de chantier.
 *
 * L’entrée est une trace : l’auteur et la date viennent du service, jamais du
 * formulaire. Une fois publiée, elle ne se modifie plus.
 */
export interface DialogueJournalProps {
  onEnregistrer: (saisie: SaisieJournal) => void;
  onFermer: () => void;
}

export function DialogueJournal({
  onEnregistrer,
  onFermer,
}: DialogueJournalProps) {
  const [titre, setTitre] = useState("");
  const [contenu, setContenu] = useState("");
  const [erreurs, setErreurs] = useState<ErreursSaisieJournal>({});

  function soumettre(evenement: React.FormEvent): void {
    evenement.preventDefault();
    const saisie: SaisieJournal = { titre: titre.trim(), contenu: contenu.trim() };
    const verdict = erreursSaisieJournal(saisie);
    if (Object.keys(verdict).length > 0) {
      setErreurs(verdict);
      return;
    }
    setErreurs({});
    onEnregistrer(saisie);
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
        <Dialog.Content className="border-ligne bg-surface shadow-panneau fixed top-1/2 left-1/2 z-50 w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border">
          <header className="border-ligne flex items-start justify-between gap-3 border-b px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-encre text-sm font-semibold tracking-tight">
                Ajouter au journal
              </Dialog.Title>
              <Dialog.Description className="text-encre-2 mt-1 text-xs leading-snug text-pretty">
                Cette entrée sera datée et signée par votre session. Elle ne se
                modifiera plus.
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
            <div className="flex flex-col gap-4 px-5 py-4">
              <Champ
                id="journal-titre"
                label="Titre"
                obligatoire
                value={titre}
                placeholder="Visite de contrôle"
                erreur={erreurs.titre}
                onChange={(evenement) => setTitre(evenement.target.value)}
              />
              <Zone
                id="journal-contenu"
                label="Contenu"
                obligatoire
                rows={6}
                value={contenu}
                placeholder="Ce qui a été observé, décidé ou constaté sur le chantier."
                erreur={erreurs.contenu}
                onChange={(evenement) => setContenu(evenement.target.value)}
              />
            </div>

            <footer className="border-ligne flex items-center justify-end gap-2 border-t px-5 py-3">
              <Bouton variante="secondaire" onClick={onFermer}>
                Annuler
              </Bouton>
              <Bouton variante="primaire" type="submit">
                Publier l’entrée
              </Bouton>
            </footer>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

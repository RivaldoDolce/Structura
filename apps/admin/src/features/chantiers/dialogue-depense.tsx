import { useState } from "react";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

import { Bouton, Champ, Selecteur } from "@/components/ui";
import {
  CATEGORIES_DEPENSE,
  LIBELLES_CATEGORIES_DEPENSE,
  erreursSaisieDepense,
} from "@/domaine/chantiers";

import type {
  CategorieDepense,
  ErreursSaisieDepense,
} from "@/domaine/chantiers";
import type { SaisieDepense } from "@/schemas/chantier";

/**
 * Ajout d’une dépense de chantier.
 *
 * Le montant est saisi en FCFA entiers, jamais recalculé depuis un autre champ.
 * Le justificatif reste facultatif mais doit être HTTPS : un lien exécutable
 * n’a rien à faire dans un dossier comptable.
 */
export interface DialogueDepenseProps {
  onEnregistrer: (saisie: SaisieDepense) => void;
  onFermer: () => void;
}

export function DialogueDepense({
  onEnregistrer,
  onFermer,
}: DialogueDepenseProps) {
  const [libelle, setLibelle] = useState("");
  const [montant, setMontant] = useState("");
  const [categorie, setCategorie] = useState<CategorieDepense>("MATERIAUX");
  const [dateDepense, setDateDepense] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [justificatif, setJustificatif] = useState("");
  const [erreurs, setErreurs] = useState<ErreursSaisieDepense>({});

  const montantNombre = Number(montant.replace(/\s/g, ""));

  function soumettre(evenement: React.FormEvent): void {
    evenement.preventDefault();
    const saisie: SaisieDepense = {
      libelle: libelle.trim(),
      montantFcfa: Number.isFinite(montantNombre) ? montantNombre : 0,
      categorie,
      dateDepense,
      justificatifUrl: justificatif.trim().length > 0 ? justificatif.trim() : null,
    };

    const verdict = erreursSaisieDepense(saisie);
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
                Ajouter une dépense
              </Dialog.Title>
              <Dialog.Description className="text-encre-2 mt-1 text-xs leading-snug text-pretty">
                La dépense est enregistrée au dossier. Une erreur comptable se
                corrigera par une écriture explicite, pas par une suppression.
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
                id="depense-libelle"
                label="Libellé"
                obligatoire
                value={libelle}
                placeholder="Ciment 50 kg — 200 sacs"
                erreur={erreurs.libelle}
                onChange={(evenement) => setLibelle(evenement.target.value)}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Champ
                  id="depense-montant"
                  label="Montant (FCFA)"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  obligatoire
                  value={montant}
                  erreur={erreurs.montantFcfa}
                  onChange={(evenement) => setMontant(evenement.target.value)}
                />
                <Champ
                  id="depense-date"
                  label="Date de la dépense"
                  type="date"
                  obligatoire
                  value={dateDepense}
                  erreur={erreurs.dateDepense}
                  onChange={(evenement) => setDateDepense(evenement.target.value)}
                />
              </div>

              <Selecteur
                id="depense-categorie"
                label="Catégorie"
                valeur={categorie}
                options={CATEGORIES_DEPENSE.map((valeur) => ({
                  valeur,
                  libelle: LIBELLES_CATEGORIES_DEPENSE[valeur],
                }))}
                erreur={erreurs.categorie}
                onChangement={(valeur) => setCategorie(valeur as CategorieDepense)}
              />

              <Champ
                id="depense-justificatif"
                label="Justificatif (URL HTTPS)"
                type="url"
                value={justificatif}
                placeholder="https://…/recu.pdf"
                indice="Facultatif. Seuls les liens HTTPS sont acceptés."
                erreur={erreurs.justificatifUrl}
                onChange={(evenement) => setJustificatif(evenement.target.value)}
              />
            </div>

            <footer className="border-ligne flex items-center justify-end gap-2 border-t px-5 py-3">
              <Bouton variante="secondaire" onClick={onFermer}>
                Annuler
              </Bouton>
              <Bouton variante="primaire" type="submit">
                Enregistrer la dépense
              </Bouton>
            </footer>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

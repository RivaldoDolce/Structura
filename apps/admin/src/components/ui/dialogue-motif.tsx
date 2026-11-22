import { useId, useState } from "react";

import * as Dialog from "@radix-ui/react-dialog";

import { raisonRefusMotif } from "@/domaine/commerce";

import { Bouton } from "./bouton";
import { Zone } from "./zone";

/**
 * Confirmation d’une transition qui exige un motif.
 *
 * Annuler une commande, réconcilier un encaissement ou rembourser un paiement
 * ne sont pas des clics anodins : l’audit doit pouvoir expliquer le geste des
 * mois plus tard. Le motif est donc saisi dans le dialogue, validé avant
 * l’appel, et jamais ajouté après coup par l’écran.
 *
 * Radix fournit le piège de focus, la fermeture par Échap et la restitution du
 * focus. Le composant reste dans `components/ui` parce que plusieurs écrans
 * posent la même question avec les mêmes règles.
 */
export interface DialogueMotifProps {
  titre: string;
  consequence: string;
  libelleConfirmer: string;
  libelleMotif?: string;
  indication?: string;
  ton?: "primaire" | "danger";
  onConfirmer: (motif: string) => void;
  onFermer: () => void;
}

export function DialogueMotif({
  titre,
  consequence,
  libelleConfirmer,
  libelleMotif = "Motif de la décision",
  indication = "Ce motif est conservé dans le journal d’audit.",
  ton = "primaire",
  onConfirmer,
  onFermer,
}: DialogueMotifProps) {
  const [motif, setMotif] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const idMotif = useId();

  function confirmer(): void {
    const refus = raisonRefusMotif(motif);
    if (refus !== null) {
      setErreur(refus);
      return;
    }
    onConfirmer(motif.trim());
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
        <Dialog.Content className="border-ligne bg-surface shadow-panneau fixed top-1/2 left-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border p-5">
          <Dialog.Title className="text-encre text-base font-semibold tracking-tight">
            {titre}
          </Dialog.Title>

          <Dialog.Description className="text-encre-2 mt-2 text-sm leading-relaxed">
            {consequence}
          </Dialog.Description>

          <form
            className="mt-4"
            onSubmit={(evenement) => {
              evenement.preventDefault();
              confirmer();
            }}
          >
            <Zone
              id={`${idMotif}-motif`}
              label={libelleMotif}
              value={motif}
              rows={3}
              maxLength={300}
              obligatoire
              indice={indication}
              erreur={erreur ?? undefined}
              onChange={(evenement) => {
                setMotif(evenement.target.value);
                if (erreur !== null) {
                  setErreur(null);
                }
              }}
            />

            <div className="mt-5 flex justify-end gap-2">
              <Bouton variante="secondaire" onClick={onFermer}>
                Annuler
              </Bouton>
              <Bouton variante={ton} type="submit">
                {libelleConfirmer}
              </Bouton>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

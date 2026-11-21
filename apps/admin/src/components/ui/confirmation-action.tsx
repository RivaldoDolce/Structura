import * as Dialog from "@radix-ui/react-dialog";

import { Bouton } from "./bouton";

/**
 * Confirmation d'une action qui retire quelque chose du site public.
 *
 * La conséquence est énoncée avant l'action, jamais après : dépublier ou
 * archiver ne doit pas se découvrir une fois la page disparue. Radix fournit
 * le piège de focus, la fermeture par Échap et la restitution du focus — trois
 * comportements trop faciles à rater pour être réécrits à la main.
 *
 * Le composant vit dans `components/ui` parce que plusieurs ressources
 * (sections, catégories, contenus) posent exactement la même question :
 * une seule écriture du dialogue, une seule discipline.
 */
export interface ConfirmationActionProps {
  titre: string;
  consequence: string;
  libelleConfirmer: string;
  /** `danger` pour une action qui retire définitivement de la vue publique. */
  ton?: "primaire" | "danger";
  onConfirmer: () => void;
  onFermer: () => void;
}

export function ConfirmationAction({
  titre,
  consequence,
  libelleConfirmer,
  ton = "primaire",
  onConfirmer,
  onFermer,
}: ConfirmationActionProps) {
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
        <Dialog.Content className="border-ligne bg-surface shadow-panneau fixed top-1/2 left-1/2 z-50 w-[min(26rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border p-5">
          <Dialog.Title className="text-encre text-base font-semibold tracking-tight">
            {titre}
          </Dialog.Title>

          <Dialog.Description className="text-encre-2 mt-2 text-sm leading-relaxed">
            {consequence}
          </Dialog.Description>

          <div className="mt-5 flex justify-end gap-2">
            <Bouton variante="secondaire" onClick={onFermer}>
              Annuler
            </Bouton>
            <Bouton variante={ton} onClick={onConfirmer}>
              {libelleConfirmer}
            </Bouton>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

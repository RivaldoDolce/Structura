import * as Dialog from "@radix-ui/react-dialog";
import { ExternalLink } from "lucide-react";

import { Bouton } from "@/components/ui";
import { LIBELLES_MOYENS_PAIEMENT } from "@/domaine/commerce";
import { formatDate, formatFcfa } from "@/lib/formatage";

import { BadgeStatutPaiement } from "./badge-statut-paiement";

import type { Paiement } from "@/schemas/commerce";

/**
 * Preuve d’un paiement, en lecture seule.
 *
 * Le back-office ne compose jamais une preuve : il affiche la référence, le
 * moyen, le montant et le document fournis par CinetPay. Un lien absent est
 * écrit comme absent, plutôt que remplacé par un bouton mort.
 */
export interface DialoguePreuvePaiementProps {
  paiement: Paiement;
  onFermer: () => void;
}

export function DialoguePreuvePaiement({
  paiement,
  onFermer,
}: DialoguePreuvePaiementProps) {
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
        <Dialog.Content className="border-ligne bg-surface shadow-panneau fixed top-1/2 left-1/2 z-50 w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border p-5">
          <Dialog.Title className="text-encre text-base font-semibold tracking-tight">
            Preuve du paiement
          </Dialog.Title>

          <Dialog.Description className="text-encre-2 mt-2 text-sm leading-relaxed">
            Informations transmises par le prestataire. Elles ne sont pas
            modifiables depuis le back-office.
          </Dialog.Description>

          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-encre-2">Commande</dt>
            <dd className="text-encre font-mono text-xs">{paiement.commandeReference}</dd>

            <dt className="text-encre-2">Client</dt>
            <dd className="text-encre">{paiement.clientNom}</dd>

            <dt className="text-encre-2">Référence CinetPay</dt>
            <dd className="text-encre font-mono text-xs">
              {paiement.referenceCinetpay ?? "—"}
            </dd>

            <dt className="text-encre-2">Montant</dt>
            <dd className="text-encre text-right tabular-nums">
              {formatFcfa(paiement.montantFcfa)}
            </dd>

            <dt className="text-encre-2">Moyen</dt>
            <dd className="text-encre">{LIBELLES_MOYENS_PAIEMENT[paiement.moyen]}</dd>

            <dt className="text-encre-2">Statut</dt>
            <dd>
              <BadgeStatutPaiement statut={paiement.statut} />
            </dd>

            <dt className="text-encre-2">Reçu le</dt>
            <dd className="text-encre tabular-nums">{formatDate(paiement.recuLe)}</dd>
          </dl>

          <div className="border-ligne mt-4 border-t pt-4">
            {paiement.preuveUrl === null ? (
              <p className="text-encre-3 text-sm">
                Aucun document de preuve n’est joint à ce paiement.
              </p>
            ) : (
              <a
                href={paiement.preuveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
              >
                Ouvrir la preuve
                <ExternalLink aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
              </a>
            )}
          </div>

          <div className="mt-5 flex justify-end">
            <Bouton variante="secondaire" onClick={onFermer}>
              Fermer
            </Bouton>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

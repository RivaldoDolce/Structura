import { TriangleAlert } from "lucide-react";

import { Bouton } from "@/components/ui";
import { messagePourOperateur } from "@/lib/message-erreur";
import type { CodeErreurRepository, ErreurRepository } from "@/repositories/erreur-repository";

import { MessageEtat } from "./message-etat";

/**
 * Échec de chargement.
 *
 * Cause, conséquence, récupération : le message vient du catalogue des codes
 * de transport, donc jamais d'un « Something went wrong ». Le bouton de
 * relance n'apparaît que s'il peut réellement relancer la requête — un
 * bouton « Réessayer » qui ne fait rien est une promesse en mensonge.
 */
export interface EtatErreurProps {
  erreur?: ErreurRepository;
  relance?: () => void;
}

/** Titres qui changent la suite proposée : un cas mérite son propre titre. */
const TITRES: Partial<Record<CodeErreurRepository, string>> = {
  UNAUTHORIZED: "Session expirée",
};

export function EtatErreur({ erreur, relance }: EtatErreurProps) {
  const code = erreur?.code ?? "INTERNAL";

  return (
    <MessageEtat
      icone={<TriangleAlert className="size-5" strokeWidth={1.75} />}
      titre={TITRES[code] ?? "Le service ne répond pas"}
      message={messagePourOperateur(code)}
      action={
        relance ? (
          <Bouton variante="secondaire" onClick={relance}>
            Réessayer
          </Bouton>
        ) : undefined
      }
    />
  );
}

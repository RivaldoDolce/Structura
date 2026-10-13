import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

import { MessageEtat } from "./message-etat";

/**
 * Liste vide.
 *
 * Écrivant ce qui manque et d'où il viendra : « aucun lead » et « aucun
 * lead correspondant à ce filtre » ne sont pas le même vide et n'appellent
 * pas la même action. L'action est donc fournie par l'appelant.
 */
export interface EtatVideProps {
  titre: string;
  message: string;
  action?: ReactNode;
}

export function EtatVide({ titre, message, action }: EtatVideProps) {
  return (
    <MessageEtat
      icone={<Inbox className="size-5" strokeWidth={1.75} />}
      titre={titre}
      message={message}
      action={action}
    />
  );
}

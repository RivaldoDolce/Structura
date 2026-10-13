import { ShieldX } from "lucide-react";

import { Bouton } from "@/components/ui";
import { messagePourOperateur } from "@/lib/message-erreur";

import { MessageEtat } from "./message-etat";

/**
 * Refus d'accès (HTTP 403).
 *
 * Distinct de l'erreur par construction : ici, réessayer ne changera
 * rien. L'écran explique, ne montre aucun bouton « Réessayer », et propose
 * de revenir au tableau de bord — ou, quand le rôle le permet, de demander
 * l'accès à un administrateur.
 */
export interface EtatInterditProps {
  retour?: () => void;
}

export function EtatInterdit({ retour }: EtatInterditProps) {
  return (
    <MessageEtat
      icone={<ShieldX className="size-5" strokeWidth={1.75} />}
      titre="Permission insuffisante"
      message={messagePourOperateur("FORBIDDEN")}
      action={
        retour ? (
          <Bouton variante="secondaire" onClick={retour}>
            Retour au tableau de bord
          </Bouton>
        ) : undefined
      }
    />
  );
}

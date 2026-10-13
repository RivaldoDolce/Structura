import { ArrowLeft, SearchX } from "lucide-react";

import { Bouton } from "@/components/ui";

import { MessageEtat } from "./message-etat";

/**
 * Route inconnue.
 *
 * Trois cas se cachent derrière une 404 : faute de frappe, lien périmé,
 * suppression de l'écran. Aucun n'est récupérable depuis cette page, donc
 * une seule issue — rentrer par le chemin connu. Le retour est obligatoire :
 * un cul-de-sac sans sortie est un défaut, pas un état.
 */
export interface EtatIntrouvableProps {
  retour: () => void;
}

export function EtatIntrouvable({ retour }: EtatIntrouvableProps) {
  return (
    <MessageEtat
      icone={<SearchX className="size-5" strokeWidth={1.75} />}
      titre="Page introuvable"
      message="Cette adresse ne correspond à aucun écran du back-office. Vérifiez la saisie ou revenez au tableau de bord."
      action={
        <Bouton
          variante="secondaire"
          onClick={retour}
          icone={<ArrowLeft className="size-4" strokeWidth={1.75} />}
        >
          Retour au tableau de bord
        </Bouton>
      }
    />
  );
}

import { useState } from "react";

import { Bouton, ConfirmationAction } from "@/components/ui";
import { nomComplet } from "@/domaine/utilisateurs";
import { formatDate } from "@/lib/formatage";

import type { CapacitesUtilisateurs } from "./capacites";
import type { UtilisateurGestion } from "@/schemas/utilisateurs";

export interface PanneauAccesProps {
  utilisateur: UtilisateurGestion;
  capacites: CapacitesUtilisateurs;
  onRevoquer: () => Promise<UtilisateurGestion | null>;
  onReactiver: () => Promise<UtilisateurGestion | null>;
}

/**
 * Accès au compte : révocation douce ou rétablissement.
 *
 * Révoquer ne supprime pas la ligne : la fiche et l'historique restent
 * consultables, et l'accès peut être rendu. La conséquence est écrite avant
 * la confirmation.
 */
export function PanneauAcces({
  utilisateur,
  capacites,
  onRevoquer,
  onReactiver,
}: PanneauAccesProps) {
  const [confirmation, setConfirmation] = useState(false);
  const [enCours, setEnCours] = useState(false);

  const revoque = utilisateur.statut === "REVOQUE";
  const nom = nomComplet(utilisateur);

  async function confirmer(): Promise<void> {
    setEnCours(true);
    const resultat = revoque ? await onReactiver() : await onRevoquer();
    setEnCours(false);
    if (resultat !== null) {
      setConfirmation(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 p-5">
      <p className="text-encre-2 text-sm leading-relaxed text-pretty">
        {revoque
          ? `Le compte est révoqué depuis le ${formatDate(utilisateur.supprimeLe)}. Il ne peut plus se connecter.`
          : "Le compte est ouvert. Révoquer l’accès coupe la connexion sans effacer la fiche."}
      </p>

      {revoque ? (
        capacites.peutReactiver(utilisateur) ? (
          <div className="flex justify-end">
            <Bouton
              variante="secondaire"
              taille="petit"
              disabled={enCours}
              onClick={() => setConfirmation(true)}
            >
              Réactiver l’accès
            </Bouton>
          </div>
        ) : null
      ) : capacites.peutRevoquer(utilisateur) ? (
        <div className="flex justify-end">
          <Bouton
            variante="danger"
            taille="petit"
            disabled={enCours}
            onClick={() => setConfirmation(true)}
          >
            Révoquer l’accès
          </Bouton>
        </div>
      ) : null}

      {confirmation ? (
        <ConfirmationAction
          titre={revoque ? "Rétablir l’accès ?" : "Révoquer l’accès ?"}
          consequence={
            revoque
              ? `« ${nom} » pourra de nouveau se connecter avec ce compte.`
              : `« ${nom} » ne pourra plus se connecter. La fiche et l’historique restent conservés ; l’accès peut être rétabli.`
          }
          libelleConfirmer={revoque ? "Réactiver l’accès" : "Révoquer l’accès"}
          ton={revoque ? "primaire" : "danger"}
          onConfirmer={confirmer}
          onFermer={() => setConfirmation(false)}
        />
      ) : null}
    </div>
  );
}

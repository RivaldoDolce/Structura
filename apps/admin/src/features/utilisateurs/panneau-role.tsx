import { useState } from "react";

import { ROLES } from "@contracts/roles";

import { Bouton, ConfirmationAction, Selecteur } from "@/components/ui";
import { nomComplet } from "@/domaine/utilisateurs";

import type { CapacitesUtilisateurs } from "./capacites";
import type { RoleKey } from "@contracts/roles";
import type { UtilisateurGestion } from "@/schemas/utilisateurs";

export interface PanneauRoleProps {
  utilisateur: UtilisateurGestion;
  capacites: CapacitesUtilisateurs;
  onChanger: (role: RoleKey) => Promise<UtilisateurGestion | null>;
}

/**
 * Changement de rôle, borné aux rôles strictement inférieurs à l'acteur.
 *
 * La liste ne propose que l'attribuable ; le service revérifie. Une
 * confirmation énonce les deux rôles avant l'écriture, parce qu'un changement
 * de privilège ne se découvre pas après coup.
 */
export function PanneauRole({
  utilisateur,
  capacites,
  onChanger,
}: PanneauRoleProps) {
  const [role, setRole] = useState<RoleKey>(utilisateur.role);
  const [confirmation, setConfirmation] = useState(false);
  const [enCours, setEnCours] = useState(false);

  const options = capacites.rolesAttribuables.map((candidat) => ({
    valeur: candidat,
    libelle: ROLES[candidat].label,
  }));

  async function confirmer(): Promise<void> {
    setEnCours(true);
    const resultat = await onChanger(role);
    // Un succès change la clé du panneau : il est remonté avec le nouveau rôle.
    if (resultat === null) {
      setEnCours(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 p-5">
      <Selecteur
        id="role-utilisateur"
        label="Rôle"
        valeur={role}
        options={options}
        onChangement={(valeur) => setRole(valeur as RoleKey)}
        indice="Seuls les rôles inférieurs au vôtre sont proposés."
        disabled={enCours}
      />

      <p className="text-encre-2 text-xs leading-relaxed text-pretty">
        Le nouveau rôle s’appliquera à la prochaine session du titulaire. Le
        rôle Super administrateur ne s’attribue pas depuis le back-office.
      </p>

      <div className="flex justify-end">
        <Bouton
          variante="secondaire"
          taille="petit"
          disabled={role === utilisateur.role || enCours}
          onClick={() => setConfirmation(true)}
        >
          Changer le rôle
        </Bouton>
      </div>

      {confirmation ? (
        <ConfirmationAction
          titre="Changer le rôle de ce compte ?"
          consequence={`« ${nomComplet(utilisateur)} » passera de ${ROLES[utilisateur.role].label} à ${ROLES[role].label}. Ses permissions seront recalculées à sa prochaine session.`}
          libelleConfirmer="Changer le rôle"
          onConfirmer={confirmer}
          onFermer={() => setConfirmation(false)}
        />
      ) : null}
    </div>
  );
}

import { Link } from "react-router-dom";

import { Panneau } from "@/components/ui";
import { nomComplet } from "@/domaine/utilisateurs";
import { formatDateHeure, initiales } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";

import { BadgeRole } from "./badge-role";
import { BadgeStatutUtilisateur } from "./badge-statut-utilisateur";

import type { UtilisateurGestion } from "@/schemas/utilisateurs";

export interface TableUtilisateursProps {
  utilisateurs: readonly UtilisateurGestion[];
  total: number;
}

/** Annuaire : une ligne par compte, le détail s'ouvre par un lien nommé. */
export function TableUtilisateurs({ utilisateurs, total }: TableUtilisateursProps) {
  return (
    <Panneau>
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3">
        <h2 className="text-encre text-sm font-semibold tracking-tight">
          Liste des comptes
        </h2>
        <p className="text-encre-2 text-xs tabular-nums">
          {utilisateurs.length === total
            ? `${total} compte${total > 1 ? "s" : ""}`
            : `${utilisateurs.length} sur ${total}`}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">
            Utilisateurs, autorité décroissante puis ordre alphabétique
          </caption>

          <thead>
            <tr className="border-ligne border-b text-left">
              <EnTete>Utilisateur</EnTete>
              <EnTete>Rôle</EnTete>
              <EnTete>Statut</EnTete>
              <EnTete>Dernière connexion</EnTete>
              <EnTete aligne="droite">Action</EnTete>
            </tr>
          </thead>

          <tbody className="divide-ligne divide-y">
            {utilisateurs.map((utilisateur) => {
              const nom = nomComplet(utilisateur);
              return (
                <tr key={utilisateur.id} className="border-ligne border-b">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="bg-surface-2 text-encre-2 flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold tracking-wide"
                      >
                        {initiales(utilisateur.prenom, utilisateur.nom)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-encre truncate font-medium">{nom}</p>
                        <p className="text-encre-2 truncate text-xs">{utilisateur.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <BadgeRole role={utilisateur.role} />
                  </td>
                  <td className="px-4 py-3">
                    <BadgeStatutUtilisateur statut={utilisateur.statut} />
                  </td>
                  <td className="text-encre-2 px-4 py-3 text-xs tabular-nums">
                    {utilisateur.derniereConnexion === null
                      ? "Jamais"
                      : formatDateHeure(utilisateur.derniereConnexion)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={cheminAdmin(`/systeme/utilisateurs/${utilisateur.id}`)}
                      aria-label={`Ouvrir le compte de ${nom}`}
                      className="text-accent text-xs font-medium hover:underline"
                    >
                      Ouvrir
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panneau>
  );
}

function EnTete({
  children,
  aligne,
}: {
  children: string;
  aligne?: "droite";
}) {
  return (
    <th
      scope="col"
      className={[
        "text-encre-3 px-4 py-2 text-[0.6875rem] font-semibold tracking-wide uppercase",
        aligne === "droite" ? "text-right" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </th>
  );
}

import { NavLink } from "react-router-dom";

import { libelleRole } from "@contracts/permissions";

import { cn } from "@/lib/cn";
import { NAVIGATION } from "@/navigation/table-navigation";
import { cheminAdmin } from "@/navigation/chemins";
import { filtrerGroupes } from "@/permissions/filtrer-navigation";

import type { EntreeNavigation, GroupeNavigation } from "@/types/navigation";
import type { SessionAdmin } from "@/schemas/admin";

export interface ProprietesSidebar {
  session: SessionAdmin;
  /** Notifié après un choix : le tiroir mobile se referme sur la navigation. */
  onNavigation?: () => void;
}

/**
 * Colonne de navigation.
 *
 * Trois états distincts pour une entrée, jamais deux :
 * — module livré et autorisé : un lien ;
 * — module livré mais interdit : rien ne s'affiche ;
 * — module non livré : le libellé reste lisible, avec la mention « Bientôt »
 *   et sans lien. Un lien qui ne mène nulle part apprend à l'opérateur à ne
 *   plus croire aux liens.
 */
export function Sidebar({ session, onNavigation }: ProprietesSidebar) {
  const { utilisateur } = session;
  const groupes = filtrerGroupes(NAVIGATION, utilisateur.role);

  if (groupes.length === 0) {
    return <nav aria-label="Navigation principale" />;
  }

  return (
    <nav
      aria-label="Navigation principale"
      className="border-ligne bg-surface flex h-full flex-col overflow-y-auto border-r px-3 py-4"
    >
      <ol className="flex flex-col gap-5">
        {groupes.map((groupe) => (
          <li key={groupe.id}>
            <Groupe groupe={groupe} onNavigation={onNavigation} />
          </li>
        ))}
      </ol>

      <div className="border-ligne mt-auto border-t pt-3">
        <p className="text-encre truncate text-sm font-medium">
          {utilisateur.prenom} {utilisateur.nom}
        </p>
        <p className="text-encre-2 truncate text-xs">{libelleRole(utilisateur.role)}</p>
      </div>
    </nav>
  );
}

interface ProprietesGroupe {
  groupe: GroupeNavigation;
  onNavigation?: () => void;
}

function Groupe({ groupe, onNavigation }: ProprietesGroupe) {
  const identifiant = `groupe-navigation-${groupe.id}`;
  return (
    <div>
      <h2
        id={identifiant}
        className="text-encre-3 px-2 pb-1.5 text-[0.6875rem] font-semibold tracking-wide uppercase"
      >
        {groupe.libelle}
      </h2>
      <ul aria-labelledby={identifiant} className="flex flex-col gap-0.5">
        {groupe.entrees.map((entree) => (
          <Entree key={entree.id} entree={entree} onNavigation={onNavigation} />
        ))}
      </ul>
    </div>
  );
}

interface ProprietesEntree {
  entree: EntreeNavigation;
  onNavigation?: () => void;
}

function Entree({ entree, onNavigation }: ProprietesEntree) {
  const Icone = entree.icone;
  const style = "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm";

  if (!entree.disponible) {
    return (
      <li aria-disabled="true" className={cn(style, "text-encre-3 cursor-not-allowed")}>
        <Icone aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
        <span className="truncate">{entree.libelle}</span>
        <span className="text-encre-3 ml-auto text-[0.6875rem] tracking-wide uppercase">
          Bientôt
        </span>
      </li>
    );
  }

  return (
    <li>
      <NavLink
        to={cheminAdmin(entree.route)}
        onClick={onNavigation}
        className={({ isActive }) =>
          cn(
            style,
            "text-encre-2 hover:bg-surface-2 hover:text-encre transition-colors duration-150",
            isActive && "bg-surface-2 text-encre font-medium"
          )
        }
      >
        <Icone aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
        <span className="truncate">{entree.libelle}</span>
      </NavLink>
    </li>
  );
}

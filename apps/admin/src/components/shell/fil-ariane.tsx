import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { cheminAdmin } from "@/navigation/chemins";
import { NAVIGATION } from "@/navigation/table-navigation";

import type { GroupeNavigation } from "@/types/navigation";

/**
 * Fil d'Ariane.
 *
 * Dérivé de la table de navigation, jamais écrit à la main : une filature
 * qui ne suit pas l'architecture affiche un chemin qui n'existe pas. Deux
 * règles de lecture : la page courante est marquée, jamais transformée en
 * lien (on ne navigue pas vers l'endroit où l'on est) ; et sur une route
 * inconnue, rien ne s'affiche — l'écran 404 parlera, avec plus de justesse
 * qu'un intitulé inventé.
 */
export function FilAriane() {
  const { pathname } = useLocation();

  const courant = NAVIGATION.flatMap((groupe: GroupeNavigation) =>
    groupe.entrees.map((entree) => ({ groupe, entree }))
  ).find(({ entree }) => cheminAdmin(entree.route) === pathname);

  if (!courant) {
    return null;
  }

  const separateur = <ChevronRight aria-hidden="true" className="text-encre-3 size-3.5 shrink-0" />;

  return (
    <nav aria-label="Fil d'Ariane" className="text-encre-2 flex items-center gap-1.5 text-xs">
      {courant.entree.route === "/" ? null : (
        <Link
          to={cheminAdmin("/")}
          className="hover:text-encre rounded-sm transition-colors duration-150"
        >
          Accueil
        </Link>
      )}

      {courant.entree.route === "/" ? null : (
        <>
          {separateur}
          <span>{courant.groupe.libelle}</span>
        </>
      )}

      {courant.entree.route === "/" ? null : separateur}

      <span aria-current="page" className="text-encre">
        {courant.entree.libelle}
      </span>
    </nav>
  );
}

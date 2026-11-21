import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { cheminAdmin } from "@/navigation/chemins";
import { NAVIGATION } from "@/navigation/table-navigation";

import type { EntreeNavigation, GroupeNavigation } from "@/types/navigation";

/**
 * Fil d'Ariane.
 *
 * Dérivé de la table de navigation, jamais écrit à la main : une filature
 * qui ne suit pas l'architecture affiche un chemin qui n'existe pas. Trois
 * règles de lecture : la page courante est marquée, jamais transformée en
 * lien (on ne navigue pas vers l'endroit où l'on est) ; sur une route
 * inconnue, rien ne s'affiche — l'écran 404 parlera, avec plus de justesse
 * qu'un intitulé inventé ; et sur une route de détail (`/nouveau`,
 * `/:identifiant`), le parent redevient un lien, avec un libellé de page
 * neutre que l'en-tête de l'écran précise.
 *
 * Un détail imbriqué sur plus d'un segment (`/sections/:id/categories`) reste
 * sans fil : la table de navigation ne porte pas cette hiérarchie, et inventer
 * « Sections › Détail › Catégories » serait faux. Le jour où la navigation
 * déclarera ces routes, le fil suivra sans être réécrit.
 */
export function FilAriane() {
  const { pathname } = useLocation();

  const entrees = NAVIGATION.flatMap((groupe: GroupeNavigation) =>
    groupe.entrees.map((entree) => ({ groupe, entree }))
  );
  const exact = entrees.find(({ entree }) => cheminAdmin(entree.route) === pathname);
  const detail = exact === undefined ? trouverDetail(pathname, entrees) : null;
  const courant = exact ?? detail?.courant;

  if (!courant) {
    return null;
  }

  const racine = courant.entree.route === "/";
  const separateur = <ChevronRight aria-hidden="true" className="text-encre-3 size-3.5 shrink-0" />;

  return (
    <nav aria-label="Fil d'Ariane" className="text-encre-2 flex items-center gap-1.5 text-xs">
      {racine ? null : (
        <Link
          to={cheminAdmin("/")}
          className="hover:text-encre rounded-sm transition-colors duration-150"
        >
          Accueil
        </Link>
      )}

      {racine ? null : (
        <>
          {separateur}
          <span>{courant.groupe.libelle}</span>
        </>
      )}

      {racine ? null : separateur}

      {detail ? (
        <>
          <Link
            to={cheminAdmin(courant.entree.route)}
            className="hover:text-encre rounded-sm transition-colors duration-150"
          >
            {courant.entree.libelle}
          </Link>
          {separateur}
          <span aria-current="page" className="text-encre">
            {detail.libelle}
          </span>
        </>
      ) : (
        <span aria-current="page" className="text-encre">
          {courant.entree.libelle}
        </span>
      )}
    </nav>
  );
}

interface CourantNavigation {
  groupe: GroupeNavigation;
  entree: EntreeNavigation;
}

interface DetailNavigation {
  courant: CourantNavigation;
  libelle: string;
}

/** Identifiant de route : les UUID sont les seuls segments de détail acceptés. */
const MOTIF_IDENTIFIANT =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Détail d'une entrée de navigation, sur un seul segment.
 *
 * On retient la route la plus longue : `/contenu/portfolio` doit gagner
 * contre un préfixe plus court si un module venait à partager son début.
 */
function trouverDetail(
  pathname: string,
  entrees: readonly CourantNavigation[]
): DetailNavigation | null {
  let meilleur: (DetailNavigation & { base: string }) | null = null;

  for (const courant of entrees) {
    if (courant.entree.route === "/") {
      continue;
    }

    const base = cheminAdmin(courant.entree.route);
    if (!pathname.startsWith(`${base}/`)) {
      continue;
    }

    const reste = pathname.slice(base.length + 1);
    if (reste.includes("/")) {
      continue;
    }

    const libelle = libelleDetail(reste);
    if (libelle === null) {
      continue;
    }

    if (meilleur === null || base.length > meilleur.base.length) {
      meilleur = { courant, libelle, base };
    }
  }

  if (meilleur === null) {
    return null;
  }

  return { courant: meilleur.courant, libelle: meilleur.libelle };
}

/** Libellé neutre d'une page de détail, ou `null` si le segment n'en est pas une. */
function libelleDetail(segment: string): string | null {
  if (segment === "nouveau") {
    return "Nouveau";
  }
  if (segment === "nouvelle") {
    return "Nouvelle";
  }
  if (MOTIF_IDENTIFIANT.test(segment)) {
    return "Détail";
  }
  return null;
}

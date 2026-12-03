import { ChevronRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { cheminAdmin } from "@/navigation/chemins";
import { correspondance } from "@/navigation/correspondance";

/**
 * Fil d'Ariane.
 *
 * Dérivé de la table de navigation, jamais écrit à la main : une filature qui
 * ne suit pas l'architecture affiche un chemin qui n'existe pas. Il repose sur
 * le même solveur que la sidebar — `correspondance` — parce que « où suis-je ?
 * » ne peut pas avoir deux réponses dans le même écran.
 *
 * Trois règles de lecture :
 * — la page courante est marquée, jamais transformée en lien (on ne navigue
 *   pas vers l'endroit où l'on est) ;
 * — sur une route de détail (`/nouveau`, `/:identifiant`), le parent redevient
 *   un lien, avec un libellé de page neutre que l'en-tête de l'écran précise ;
 * — sur une adresse que la navigation ne sait pas nommer, rien ne s'affiche :
 *   l'écran 404 parlera, avec plus de justesse qu'un intitulé inventé.
 */
export function FilAriane() {
  const { pathname } = useLocation();
  const courante = correspondance(pathname);

  if (courante === null) {
    return null;
  }

  // Un reste non nommé n'est pas un détail : c'est une adresse inconnue.
  const reste = courante.reste.length > 0 ? libelleDetail(courante.reste[0]!) : null;
  if (courante.reste.length > 0 && reste === null) {
    return null;
  }

  const racine = courante.entree.route === "/";
  const separateur = (
    <ChevronRight aria-hidden="true" className="text-encre-3 size-3.5 shrink-0" />
  );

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
          <span>{courante.groupe.libelle}</span>
        </>
      )}

      {racine ? null : separateur}

      {reste === null ? (
        <span aria-current="page" className="text-encre">
          {courante.entree.libelle}
        </span>
      ) : (
        <>
          <Link
            to={cheminAdmin(courante.entree.route)}
            className="hover:text-encre rounded-sm transition-colors duration-150"
          >
            {courante.entree.libelle}
          </Link>
          {separateur}
          <span aria-current="page" className="text-encre">
            {reste}
          </span>
        </>
      )}
    </nav>
  );
}

/** Identifiant de route : les UUID sont les seuls segments de détail acceptés. */
const MOTIF_IDENTIFIANT =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

import { Link, useLocation } from "react-router-dom";

import { libelleRole } from "@contracts/permissions";

import { LogoStructura } from "@/components/marque/logo-structura";
import { cn } from "@/lib/cn";
import { initiales } from "@/lib/formatage";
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
 * Colonne de navigation — v4 « atelier ».
 *
 * La colonne est coulée contre le bord gauche, séparée par un filet : c'est
 * le port d'attache de la console, pas une carte posée sur une scène. La
 * marque ouvre la colonne, le profil la ferme : deux repères fixes entre
 * lesquels la navigation défile.
 *
 * Trois états distincts pour une entrée, jamais deux :
 * — module livré et autorisé : un lien ;
 * — module livré mais interdit : rien ne s'affiche ;
 * — module non livré : le libellé reste lisible, avec la mention « Bientôt »
 * et sans lien. Un lien qui ne mène nulle part apprend à l'opérateur à ne
 * plus croire aux liens.
 *
 * L'entrée active est marquée par trois signes concordants — fond enfoncé,
 * encre pleine, liseré latérite — et par `aria-current`. L'accent reste
 * rare : la colonne entière ne compte qu'un liseré à la fois.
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
      className="flex h-full flex-col overflow-hidden"
    >
      <div className="border-ligne flex shrink-0 items-center gap-2.5 border-b px-4 py-3">
        <LogoStructura taille={28} />
        <div className="min-w-0">
          <p className="text-encre font-display truncate text-sm leading-5 font-semibold">
            Structura
          </p>
          <p className="text-encre-3 font-mono text-xs leading-4">Back-office</p>
        </div>
      </div>

      <ol className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-2 py-4">
        {groupes.map((groupe) => (
          <li key={groupe.id}>
            <Groupe groupe={groupe} onNavigation={onNavigation} />
          </li>
        ))}
      </ol>

      <div className="border-ligne flex shrink-0 items-center gap-2.5 border-t px-4 py-3">
        <span
          aria-hidden="true"
          className="border-ligne bg-surface-2 text-encre-2 flex size-8 shrink-0 items-center justify-center rounded-xs border font-mono text-xs font-medium"
        >
          {initiales(utilisateur.prenom, utilisateur.nom)}
        </span>
        <div className="min-w-0">
          <p className="text-encre truncate text-sm leading-5 font-medium">
            {utilisateur.prenom} {utilisateur.nom}
          </p>
          <p className="text-encre-2 truncate text-xs leading-4">
            {libelleRole(utilisateur.role)} · {session.permissions.length} accès
          </p>
        </div>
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
        className="text-encre-3 px-2 pb-1.5 text-xs leading-4 font-medium"
      >
        {groupe.libelle}
      </h2>
      <ul aria-labelledby={identifiant} className="flex flex-col gap-px">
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
  const { pathname } = useLocation();
  const actif = estRouteActive(entree.route, pathname);
  const style = "flex h-8 items-center gap-2.5 rounded-md px-2 text-sm";

  if (!entree.disponible) {
    return (
      <li
        aria-disabled="true"
        className={cn(style, "text-encre-3 cursor-default")}
        title="Module non livré"
      >
        <Icone aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
        <span className="truncate">{entree.libelle}</span>
        <span className="text-encre-3 ml-auto font-mono text-xs">Bientôt</span>
      </li>
    );
  }

  return (
    <li>
      <Link
        to={cheminAdmin(entree.route)}
        onClick={onNavigation}
        // La scène change par une View Transition ; le chrome (sidebar,
        // topbar) reste immobile. Les navigateurs sans API retombent sur
        // l'entrée `entree-scene`, sans erreur.
        viewTransition
        aria-current={actif ? "page" : undefined}
        className={cn(
          style,
          "hover:bg-surface-2 text-encre-2 transition-colors duration-100",
          // Actif : le fond s'enfonce d'un cran, l'encre passe au plein, et
          // un liseré de 2 px prend la place vacante du filet.
          actif && "bg-surface-2 carte-liser text-encre font-medium"
        )}
      >
        <Icone
          aria-hidden="true"
          className={cn("size-4 shrink-0", actif ? "text-accent" : "text-encre-3")}
          strokeWidth={1.75}
        />
        <span className="truncate">{entree.libelle}</span>
      </Link>
    </li>
  );
}

/** Retire les barres finales : `/admin/` et `/admin` désignent la même page. */
function sansBarreFinale(chemin: string): string {
  const normalise = chemin.replace(/\/+$/, "");
  return normalise === "" ? "/" : normalise;
}

/**
 * Active une entrée sur sa route exacte, ou sur une fiche enfant pour les
 * modules : une fiche de détail reste dans son module, et le rail le dit.
 * La racine, elle, n'est active que sur la racine — sinon « Tableau de bord »
 * s'allumerait sur tout le back-office.
 */
function estRouteActive(route: string, cheminCourant: string): boolean {
  const cible = sansBarreFinale(cheminAdmin(route));
  const courant = sansBarreFinale(cheminCourant);

  if (route === "/") {
    return courant === cible;
  }

  return courant === cible || courant.startsWith(`${cible}/`);
}

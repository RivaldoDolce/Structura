import { Link, useLocation } from "react-router-dom";

import { libelleRole } from "@contracts/permissions";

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
 * Colonne de navigation — v3 : un panneau flottant.
 *
 * Le parent (`admin-shell`) lui laisse une marge : la colonne n'est plus
 * coulée dans le bord de l'écran, elle est posée sur la scène comme un
 * instrument. Le sceau de marque ouvre la colonne, le profil la ferme :
 * deux repères fixes entre lesquels la navigation défile.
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
      className={cn(
        "border-ligne bg-surface/70 shadow-panneau flex h-full flex-col overflow-hidden",
        "rounded-lg border px-3 py-5 backdrop-blur-xl"
      )}
    >
      <div className="flex shrink-0 items-center gap-3 px-1 pb-5">
        <span
          aria-hidden="true"
          className="sceau-marque text-accent-encre flex size-9 shrink-0 items-center justify-center rounded-md font-mono text-base font-bold"
        >
          S
        </span>
        <div className="min-w-0">
          <p className="text-encre truncate text-sm font-semibold tracking-tight">Structura</p>
          <p className="text-encre-3 font-mono text-[0.625rem] tracking-[0.2em] uppercase">
            Back-office
          </p>
        </div>
      </div>

      <ol className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pr-1">
        {groupes.map((groupe) => (
          <li key={groupe.id}>
            <Groupe groupe={groupe} onNavigation={onNavigation} />
          </li>
        ))}
      </ol>

      <div className="border-ligne bg-surface-2/60 mt-4 flex shrink-0 items-center gap-3 rounded-md border p-2.5">
        <span
          aria-hidden="true"
          className="bg-accent/12 text-accent flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
        >
          {initiales(utilisateur.prenom, utilisateur.nom)}
        </span>
        <div className="min-w-0">
          <p className="text-encre truncate text-sm font-medium">
            {utilisateur.prenom} {utilisateur.nom}
          </p>
          <p className="text-encre-2 truncate text-xs">{libelleRole(utilisateur.role)}</p>
          <p className="text-encre-3 mt-0.5 font-mono text-[0.625rem] tracking-[0.16em] uppercase">
            {session.permissions.length} accès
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
        className="text-encre-3 px-2 pb-2 text-[0.6875rem] font-semibold tracking-[0.14em] uppercase"
      >
        {groupe.libelle}
      </h2>
      <ul aria-labelledby={identifiant} className="flex flex-col gap-1">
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
  const style = "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm";

  if (!entree.disponible) {
    return (
      <li aria-disabled="true" className={cn(style, "text-encre-3 cursor-not-allowed")}>
        <span className="bg-surface-2 flex size-7 shrink-0 items-center justify-center rounded-sm">
          <Icone aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
        </span>
        <span className="truncate">{entree.libelle}</span>
        <span className="text-encre-3 ml-auto text-[0.6875rem] tracking-wide uppercase">
          Bientôt
        </span>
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
        // l'entrée `montee-scene`, sans erreur.
        viewTransition
        aria-current={actif ? "page" : undefined}
        className={cn(
          style,
          "text-encre-2 hover:bg-surface-2 hover:text-encre transition-colors duration-150",
          actif && "bg-surface-2 text-encre font-medium"
        )}
      >
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-sm transition-colors duration-150",
            actif ? "bg-accent/14 text-accent" : "bg-surface-2 text-encre-3"
          )}
        >
          <Icone aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
        </span>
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

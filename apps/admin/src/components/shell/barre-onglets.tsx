import { Layers } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { permissionsDu } from "@contracts/permissions";

import { cn } from "@/lib/cn";
import { cheminAdmin } from "@/navigation/chemins";
import { entreeActive } from "@/navigation/correspondance";
import { ROUTE_PAR_MODULE } from "@/navigation/routes-modules";
import { NAVIGATION } from "@/navigation/table-navigation";

import type { EntreeNavigation, ModuleId } from "@/types/navigation";
import type { RoleKey } from "@contracts/roles";

/**
 * Barre d'onglets du pouce — la navigation première sur mobile.
 *
 * Le tiroir latéral du desktop est une navigation de rat de laboratoire : il
 * faut ouvrir un panneau, puis chercher la ligne qu'on veut. Sur un téléphone
 * tenu à une main, les quatre écrans les plus fréquents doivent être sous le
 * pouce en permanence, et le reste derrière un cinquième onglet.
 *
 * Quatre destinations, pas huit : une barre d'onglets qui tient dix libellés
 * redevient un menu. La liste de priorité est déclarée ici ; si le rôle n'a
 * pas droit à l'une d'elles, l'onglet disparaît au lieu de s'afficher grisé —
 * un back-office ne montre pas ce que l'opérateur ne peut pas ouvrir.
 *
 * Les cibles font 56 px et le libellé passe sous l'icône : c'est la convention
 * que la mémoire musculaire du mobile attend, pas un choix de style.
 */
const ONGLETS: readonly ModuleId[] = ["dashboard", "leads", "devis", "chantiers"];

interface ProprietesOnglets {
  role: RoleKey;
  /** Notifié à chaque choix : le tiroir « Plus » se referme sur la navigation. */
  onOuvrirPlus?: () => void;
}

/** Les entrées de navigation qui existent, sont livrées et autorisées. */
function entreesUtilisables(role: RoleKey): EntreeNavigation[] {
  const permissions = new Set(permissionsDu(role));
  const parId = new Map(
    NAVIGATION.flatMap((groupe) => groupe.entrees).map((entree) => [entree.id, entree] as const)
  );

  return ONGLETS.map((id) => parId.get(id)).filter(
    (entree): entree is EntreeNavigation =>
      entree !== undefined &&
      entree.disponible &&
      (entree.permission === null || permissions.has(entree.permission))
  );
}

export function BarreOnglets({ role, onOuvrirPlus }: ProprietesOnglets) {
  const { pathname } = useLocation();
  const actif = entreeActive(pathname);
  const entrees = entreesUtilisables(role);

  if (entrees.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Navigation rapide"
      className="border-ligne bg-surface fixed inset-x-0 bottom-0 z-30 flex border-t pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {entrees.map((entree) => {
        const Icone = entree.icone;
        const courant = actif === entree.id;
        return (
          <Link
            key={entree.id}
            to={cheminAdmin(ROUTE_PAR_MODULE[entree.id])}
            aria-current={courant ? "page" : undefined}
            className={cn(
              "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-2.5 text-xs leading-4 transition-colors",
              courant ? "text-encre font-medium" : "text-encre-2"
            )}
          >
            <Icone
              aria-hidden="true"
              className={cn("size-5", courant ? "text-accent" : "text-encre-3")}
              strokeWidth={1.75}
            />
            <span className="max-w-full truncate">{entree.libelle}</span>
            {/* Le liseré du module actif se pose en haut de l'onglet : c'est le
                même signe que dans la colonne de navigation du desktop. */}
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-0 h-0.5 w-8",
                courant ? "bg-accent-fond" : "bg-transparent"
              )}
            />
          </Link>
        );
      })}

      <button
        type="button"
        onClick={onOuvrirPlus}
        className="text-encre-2 flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 py-2.5 text-xs leading-4 transition-colors"
      >
        <Layers aria-hidden="true" className="text-encre-3 size-5" strokeWidth={1.75} />
        <span>Plus</span>
      </button>
    </nav>
  );
}

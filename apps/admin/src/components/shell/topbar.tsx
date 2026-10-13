import { Moon, PanelLeft, Search, Sun } from "lucide-react";

import type { Theme } from "@/hooks/use-theme";
import { cn } from "@/lib/cn";

export interface ProprietesTopbar {
  theme: Theme;
  onOuvrirMenu: () => void;
  onOuvrirPalette: () => void;
  onBasculerTheme: () => void;
}

/**
 * Barre supérieure.
 *
 * Elle ne change pas d'écran : elle donne accès aux trois commandes qui
 * traversent les écrans — la navigation sur petit écran, la recherche, et le
 * thème. Le raccourci `⌘K` est affiché plutôt que caché : un raccourci
 * connu accélère l'opérateur, un raccourci deviné l'énerve.
 */
export function Topbar({
  theme,
  onOuvrirMenu,
  onOuvrirPalette,
  onBasculerTheme,
}: ProprietesTopbar) {
  const basculeTheme = theme === "light" ? "Passer en thème sombre" : "Passer en thème clair";

  return (
    <div className="border-ligne bg-surface flex h-14 items-center gap-3 border-b px-4">
      <button
        type="button"
        onClick={onOuvrirMenu}
        aria-label="Ouvrir la navigation"
        className={cn(
          "text-encre-2 hover:bg-surface-2 hover:text-encre -ml-1 rounded-md p-2 transition-colors duration-150",
          "lg:hidden"
        )}
      >
        <PanelLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </button>

      <div className="flex-1" />

      <button
        type="button"
        onClick={onOuvrirPalette}
        className={cn(
          "border-bordure bg-page flex h-8 items-center gap-2 rounded-md border px-2.5 text-sm",
          "text-encre-2 hover:bg-surface-2 hover:text-encre transition-colors duration-150"
        )}
      >
        <Search aria-hidden="true" className="size-4" strokeWidth={1.75} />
        <span>Rechercher</span>
        <kbd className="border-ligne text-encre-3 ml-2 rounded-sm border px-1 font-sans text-[0.6875rem]">
          ⌘K
        </kbd>
      </button>

      <button
        type="button"
        onClick={onBasculerTheme}
        aria-label={basculeTheme}
        aria-pressed={theme === "dark"}
        className={cn(
          "text-encre-2 rounded-md p-2 transition-colors duration-150",
          "hover:bg-surface-2 hover:text-encre"
        )}
      >
        <IconeTheme theme={theme} />
      </button>
    </div>
  );
}

/** Icône de la bascule : elle montre le thème qu'on rejoint, pas celui qu'on quitte. */
function IconeTheme({ theme }: { theme: Theme }) {
  if (theme === "light") {
    return <Moon aria-hidden="true" className="size-5" strokeWidth={1.75} />;
  }
  return <Sun aria-hidden="true" className="size-5" strokeWidth={1.75} />;
}

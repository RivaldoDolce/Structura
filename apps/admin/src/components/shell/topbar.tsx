import { useEffect, useState } from "react";
import { Moon, PanelLeft, Search, Sun } from "lucide-react";

import type { Theme } from "@/hooks/use-theme";
import { formaterHeure } from "@/lib/horloge";
import { cn } from "@/lib/cn";

export interface ProprietesTopbar {
  theme: Theme;
  onOuvrirMenu: () => void;
  onOuvrirPalette: () => void;
  onBasculerTheme: () => void;
}

/**
 * Barre supérieure — v3.1 « NEXUS ».
 *
 * Elle ne change pas d'écran : elle donne accès aux trois commandes qui
 * traversent les écrans — la navigation sur petit écran, la recherche, et le
 * thème. Le raccourci `⌘K` est affiché plutôt que caché : un raccourci
 * connu accélère l'opérateur, un raccourci deviné l'énerve.
 *
 * Le bloc de gauche est un repère de console, pas une donnée inventée : un
 * point d'accent décoratif, le mot « Console », et l'heure locale réelle.
 * L'horloge est `aria-hidden` : elle change chaque seconde et n'apprend rien
 * à un lecteur d'écran qui consulte un écran de gestion.
 *
 * La barre laisse deviner le contenu qui glisse dessous : translucide et
 * floutée, elle flotte au-dessus du travail sans le masquer. La lecture
 * reste AA : la teinte perçue est un mélange page/surface, deux fonds sur
 * lesquels l'encre est mesurée.
 */
export function Topbar({
  theme,
  onOuvrirMenu,
  onOuvrirPalette,
  onBasculerTheme,
}: ProprietesTopbar) {
  const basculeTheme = theme === "light" ? "Passer en thème sombre" : "Passer en thème clair";

  return (
    <div
      className={cn(
        "topbar-hud bg-page/70 flex h-16 items-center gap-3 px-5 backdrop-blur-xl lg:px-8"
      )}
    >
      <button
        type="button"
        onClick={onOuvrirMenu}
        aria-label="Ouvrir la navigation"
        className={cn(
          "text-encre-2 hover:bg-surface-2 hover:text-encre -ml-1.5 rounded-md p-2 transition-colors duration-150",
          "lg:hidden"
        )}
      >
        <PanelLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </button>

      <div className="hidden items-center gap-3 lg:flex">
        <span aria-hidden="true" className="pastille-signal" />
        <span className="text-encre-3 font-mono text-[0.625rem] tracking-[0.22em] uppercase">
          Console
        </span>
        <span aria-hidden="true" className="bg-ligne h-3 w-px" />
        <Horloge />
      </div>

      <div className="flex-1" />

      <button
        type="button"
        onClick={onOuvrirPalette}
        className={cn(
          "recherche-hud border-ligne bg-surface/80 flex h-10 items-center gap-2.5 rounded-md border pr-2.5 pl-3.5 text-sm shadow-panneau",
          "text-encre-2 hover:bg-surface-2 hover:text-encre"
        )}
      >
        <Search aria-hidden="true" className="size-4" strokeWidth={1.75} />
        <span>Rechercher</span>
        <kbd className="border-ligne bg-surface text-encre-3 ml-3 rounded-sm border px-1.5 font-mono text-[0.6875rem]">
          ⌘K
        </kbd>
      </button>

      <button
        type="button"
        onClick={onBasculerTheme}
        aria-label={basculeTheme}
        aria-pressed={theme === "dark"}
        className={cn(
          "border-ligne bg-surface/80 text-encre-2 rounded-md border p-2.5 shadow-panneau transition-colors duration-150",
          "hover:bg-surface-2 hover:text-encre"
        )}
      >
        {/* Le remontage par `key` relance l'animation d'arrivée : l'icône
            tourne vers le thème qu'on rejoint. */}
        <IconeTheme key={theme} theme={theme} />
      </button>
    </div>
  );
}

/**
 * Horloge locale du HUD.
 *
 * Elle bat à la seconde et n'écrit jamais dans le DOM accessible. Le
 * `dateTime` reste l'instant réel : si un jour un écran veut lire l'heure,
 * il lit la même source, pas un texte formaté.
 */
function Horloge() {
  const [instant, setInstant] = useState(() => new Date());

  useEffect(() => {
    const battement = window.setInterval(() => setInstant(new Date()), 1000);
    return () => window.clearInterval(battement);
  }, []);

  return (
    <time
      aria-hidden="true"
      dateTime={instant.toISOString()}
      className="horloge-hud text-encre-2 font-mono text-xs"
    >
      {formaterHeure(instant)}
    </time>
  );
}

/** Icône de la bascule : elle montre le thème qu'on rejoint, pas celui qu'on quitte. */
function IconeTheme({ theme }: { theme: Theme }) {
  if (theme === "light") {
    return <Moon aria-hidden="true" className="icone-theme size-5" strokeWidth={1.75} />;
  }
  return <Sun aria-hidden="true" className="icone-theme size-5" strokeWidth={1.75} />;
}

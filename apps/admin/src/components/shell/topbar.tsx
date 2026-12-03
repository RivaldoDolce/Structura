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
 * Barre supérieure — v4 « atelier ».
 *
 * Elle ne change pas d'écran : elle donne accès aux trois commandes qui
 * traversent les écrans — la navigation sur petit écran, la recherche, et le
 * thème. Le raccourci `⌘K` est affiché plutôt que caché : un raccourci connu
 * accélère l'opérateur, un raccourci deviné l'énerve.
 *
 * La barre est opaque et séparée du contenu par son filet de bordure : un
 * bandeau translucide et flouté fait transparaître les chiffres des tableaux
 * sous les contrôles, ce qui est exactement ce qu'on ne veut pas d'une barre
 * collée au travail.
 *
 * Le bloc de gauche est un repère de console : la pastille de la marque, le
 * mot « Console », et l'heure locale réelle. L'horloge est `aria-hidden` :
 * elle change chaque minute et n'apprend rien à un lecteur d'écran.
 */
export function Topbar({
  theme,
  onOuvrirMenu,
  onOuvrirPalette,
  onBasculerTheme,
}: ProprietesTopbar) {
  const basculeTheme = theme === "light" ? "Passer en thème sombre" : "Passer en thème clair";

  return (
    <div className="border-ligne bg-surface flex h-14 items-center gap-3 border-b px-4 lg:px-6">
      <button
        type="button"
        onClick={onOuvrirMenu}
        aria-label="Ouvrir la navigation"
        className={cn(
          "text-encre-2 hover:bg-surface-2 hover:text-encre -ml-1.5 rounded-md p-2 transition-colors duration-100",
          "lg:hidden"
        )}
      >
        <PanelLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </button>

      <div className="hidden items-center gap-2.5 lg:flex">
        <span aria-hidden="true" className="pastille-signal" />
        <span className="text-encre-3 font-mono text-xs leading-4">Console</span>
        <span aria-hidden="true" className="bg-ligne h-3.5 w-px" />
        <Horloge />
      </div>

      <div className="flex-1" />

      <button
        type="button"
        onClick={onOuvrirPalette}
        className={cn(
          "border-ligne bg-surface-2 text-encre-2 hover:border-bordure flex h-9 w-56 items-center gap-2.5 rounded-md border pr-2 pl-3 text-sm transition-colors duration-100",
          "hover:text-encre"
        )}
      >
        <Search aria-hidden="true" className="size-4" strokeWidth={1.75} />
        <span className="truncate">Rechercher</span>
        <kbd className="border-ligne bg-surface text-encre-3 ml-auto rounded-xs border px-1.5 font-mono text-xs">
          ⌘K
        </kbd>
      </button>

      <button
        type="button"
        onClick={onBasculerTheme}
        aria-label={basculeTheme}
        aria-pressed={theme === "dark"}
        className={cn(
          "border-ligne bg-surface-2 text-encre-2 hover:border-bordure hover:text-encre rounded-md border p-2 transition-colors duration-100"
        )}
      >
        <IconeTheme theme={theme} />
      </button>
    </div>
  );
}

/**
 * Horloge de la barre.
 *
 * Elle bat à la minute : une console a besoin de l'heure de bordée, pas d'un
 * compteur de secondes qui repeindrait la barre mille fois par heure. Le
 * `dateTime` reste l'instant réel : si un écran veut lire l'heure, il lit la
 * même source, pas un texte formaté.
 */
function Horloge() {
  const [instant, setInstant] = useState(() => new Date());

  useEffect(() => {
    let battement = 0;
    // Premier réglage sur la minute pile, puis un tick régulier : deux
    // écouteurs mal regléus laisseraient l'heure dériver d'une minute.
    const maintenant = new Date();
    const jusquProchaineMinute =
      (60 - maintenant.getSeconds()) * 1000 - maintenant.getMilliseconds();

    const montre = window.setTimeout(() => {
      setInstant(new Date());
      battement = window.setInterval(() => setInstant(new Date()), 60_000);
    }, jusquProchaineMinute);

    return () => {
      window.clearTimeout(montre);
      if (battement !== 0) {
        window.clearInterval(battement);
      }
    };
  }, []);

  return (
    <time
      aria-hidden="true"
      dateTime={instant.toISOString()}
      className="text-encre-2 font-mono text-xs tabular-nums"
    >
      {formaterHeure(instant)}
    </time>
  );
}

/** Icône de la bascule : elle montre le thème qu'on rejoint, pas celui qu'on quitte. */
function IconeTheme({ theme }: { theme: Theme }) {
  if (theme === "light") {
    return <Moon aria-hidden="true" className="size-5" strokeWidth={1.75} />;
  }
  return <Sun aria-hidden="true" className="size-5" strokeWidth={1.75} />;
}

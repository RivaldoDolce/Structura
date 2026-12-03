import { useEffect, useState } from "react";
import { Moon, Search, Sun } from "lucide-react";

import type { Theme } from "@/hooks/use-theme";
import { formaterHeure } from "@/lib/horloge";
import { cn } from "@/lib/cn";

export interface ProprietesTopbar {
  theme: Theme;
  /** Titre de l'écran courant, lu par la barre d'application du mobile. */
  titre: string | null;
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
 * Sur téléphone la barre devient un bandeau d'application : le titre de
 * l'écran à gauche, deux commandes à droite, des cibles de 44 px. Le titre est
 * `aria-hidden` — l'écran porte déjà son `h1` juste en dessous, et une
 * console lecteur d'écran n'a rien à gagner à l'entendre deux fois.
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
export function Topbar({ theme, titre, onOuvrirPalette, onBasculerTheme }: ProprietesTopbar) {
  const basculeTheme = theme === "light" ? "Passer en thème sombre" : "Passer en thème clair";

  return (
    <div className="border-ligne bg-surface flex h-14 items-center gap-2 border-b px-3 lg:gap-3 lg:px-6">
      {/* Titre d'application sur téléphone ; la marque et l'heure reprennent
          la place sur desktop. */}
      <span
        aria-hidden={titre ? true : undefined}
        className="text-encre font-display min-w-0 truncate text-base font-semibold lg:hidden"
      >
        {titre ?? "Structura"}
      </span>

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
        aria-label="Rechercher une commande"
        className={cn(
          "border-ligne bg-surface-2 text-encre-2 hover:border-bordure flex h-11 items-center justify-center gap-2.5 rounded-md border px-3 text-sm transition-colors duration-100 lg:h-9 lg:w-56 lg:justify-start lg:pr-2 lg:pl-3",
          "hover:text-encre"
        )}
      >
        <Search aria-hidden="true" className="size-5 lg:size-4" strokeWidth={1.75} />
        <span className="hidden truncate lg:inline">Rechercher</span>
        <kbd className="border-ligne bg-surface text-encre-3 ml-auto hidden rounded-xs border px-1.5 font-mono text-xs lg:inline">
          ⌘K
        </kbd>
      </button>

      <button
        type="button"
        onClick={onBasculerTheme}
        aria-label={basculeTheme}
        aria-pressed={theme === "dark"}
        className={cn(
          "border-ligne bg-surface-2 text-encre-2 hover:border-bordure hover:text-encre size-11 shrink-0 rounded-md border transition-colors duration-100 lg:size-auto lg:border-0 lg:bg-transparent lg:p-2"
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

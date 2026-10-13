import { useCallback, useEffect, useState } from "react";

/** Clé de préférence de thème — un choix d'opérateur survit aux sessions. */
export const CLE_STOCKAGE_THEME = "structura.theme";

export type Theme = "light" | "dark";

const REQUETE_THEME_SOMBRE = "(prefers-color-scheme: dark)";

/**
 * Thème de l'application admin.
 *
 * Trois règles, dans l'ordre : le choix enregistré l'emporte ; à défaut, la
 * préférence système s'applique — le clair restant le défaut du cahier §46 — ;
 * et tant que l'opérateur n'a pas tranché, un changement système est suivi
 * en direct. L'attribution sur la racine document se fait dans un effet, de
 * sorte qu'aucun écran ne s'affiche d'abord dans le mauvais thème.
 */
export interface UseTheme {
  theme: Theme;
  basculer: () => void;
}

export function useTheme(): UseTheme {
  const [theme, setTheme] = useState<Theme>(() => lireChoix() ?? preferenceSysteme());

  // Écriture sur le document, pas sur un composant : le thème appartient à
  // toute l'application, y compris aux portails et aux éléments hors écran.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    const media = window.matchMedia(REQUETE_THEME_SOMBRE);
    const surChangement = (): void => {
      if (lireChoix() !== null) {
        return;
      }
      setTheme(preferenceSysteme());
    };
    media.addEventListener("change", surChangement);
    return () => media.removeEventListener("change", surChangement);
  }, []);

  const basculer = useCallback(() => {
    setTheme((courant) => {
      const suivant: Theme = courant === "light" ? "dark" : "light";
      ecrireChoix(suivant);
      return suivant;
    });
  }, []);

  return { theme, basculer };
}

/** Choix explicite de l'opérateur, ou `null` s'il n'y en a aucun de valable. */
function lireChoix(): Theme | null {
  try {
    const valeur = localStorage.getItem(CLE_STOCKAGE_THEME);
    return valeur === "light" || valeur === "dark" ? valeur : null;
  } catch {
    // Stockage refusé (mode privé, quotas) : la préférence système suffit.
    return null;
  }
}

/** Persiste le choix ; un stockage indisponible ne casse jamais la bascule. */
function ecrireChoix(theme: Theme): void {
  try {
    localStorage.setItem(CLE_STOCKAGE_THEME, theme);
  } catch {
    // Le thème reste appliqué pour la session en cours.
  }
}

/** Préférence système du moment — cible par défaut en l'absence de choix. */
function preferenceSysteme(): Theme {
  return window.matchMedia(REQUETE_THEME_SOMBRE).matches ? "dark" : "light";
}

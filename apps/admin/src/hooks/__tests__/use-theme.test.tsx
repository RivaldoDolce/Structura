import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { CLE_STOCKAGE_THEME, useTheme } from "../use-theme";

/**
 * Le thème conditionne le contraste de toute l'interface : il est appliqué sur
 * la racine document dès le montage (aucun écran clignote), persisté après un
 * choix explicite, et suit la préférence système tant que l'opérateur n'a pas
 * tranché. Les tests pilotent `matchMedia` pour couvrir les deux directions.
 */
describe("useTheme", () => {
  const matchMediaOriginal = window.matchMedia;

  /** Préférence système pilotée par le test, avec capture du listener `change`. */
  function piloterMatchMedia(etat: { sombre: boolean }): () => void {
    let surChangement: EventListener | undefined;

    window.matchMedia = (requete: string): MediaQueryList =>
      ({
        matches: etat.sombre,
        media: requete,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: (_type: string, listener: EventListenerOrEventListenerObject): void => {
          if (typeof listener === "function") {
            surChangement = listener;
          }
        },
        removeEventListener: (
          _type: string,
          listener: EventListenerOrEventListenerObject
        ): void => {
          if (surChangement === listener) {
            surChangement = undefined;
          }
        },
        dispatchEvent: () => false,
      }) as MediaQueryList;

    return () => surChangement?.(new Event("change"));
  }

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
  });

  afterEach(() => {
    window.matchMedia = matchMediaOriginal;
  });

  it("applique le thème clair par défaut sur la racine document", () => {
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("suit la préférence système sombre tant qu'aucun choix n'est enregistré", () => {
    piloterMatchMedia({ sombre: true });
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("laisse un choix enregistré primer sur la préférence système", () => {
    localStorage.setItem(CLE_STOCKAGE_THEME, "light");
    piloterMatchMedia({ sombre: true });
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe("light");
  });

  it("bascule le thème et persiste le choix pour les sessions suivantes", () => {
    const { result } = renderHook(() => useTheme());

    act(() => result.current.basculer());

    expect(result.current.theme).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(CLE_STOCKAGE_THEME)).toBe("dark");
  });

  it("réagit à un changement de préférence système tant que l'opérateur n'a pas tranché", async () => {
    const etat = { sombre: false };
    const declencherChangement = piloterMatchMedia(etat);
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe("light");

    etat.sombre = true;
    declencherChangement();

    await waitFor(() => expect(result.current.theme).toBe("dark"));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("ignore la préférence système après un choix explicite de l'opérateur", async () => {
    const etat = { sombre: false };
    const declencherChangement = piloterMatchMedia(etat);
    const { result } = renderHook(() => useTheme());
    act(() => result.current.basculer());
    expect(result.current.theme).toBe("dark");

    etat.sombre = false;
    declencherChangement();
    await Promise.resolve();

    expect(result.current.theme).toBe("dark");
  });
});

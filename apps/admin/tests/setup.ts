import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

/**
 * La suite tourne avec `globals: false` : Testing Library ne peut donc pas
 * enregistrer lui-même son nettoyage, et le DOM d'un test s'accumulerait
 * dans le suivant — un `getByRole` global trouverait alors le panneau du
 * test précédent. On branche le nettoyage explicitement.
 */
afterEach(() => {
  cleanup();
});

/**
 * jsdom ne fournit ni matchMedia ni requestAnimationFrame : la même
 * couverture que la suite du site, avec `prefers-color-scheme: light` par
 * défaut. Chaque test reste libre de remplacer `matchMedia` pour simuler
 * une préférence système ou un mouvement réduit.
 */
if (typeof window !== "undefined") {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (requete: string) => ({
      matches: false,
      media: requete,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}

if (typeof globalThis.requestAnimationFrame !== "function") {
  globalThis.requestAnimationFrame = (rappel: FrameRequestCallback): number =>
    setTimeout(() => rappel(performance.now()), 0) as unknown as number;
  globalThis.cancelAnimationFrame = (id: number): void => clearTimeout(id);
}

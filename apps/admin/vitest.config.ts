import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vitest/config";

/**
 * Suite de tests de l'application admin, isolée de la suite du site :
 * la CI valide `site` et `admin` dans deux jobs distincts (cahier §70).
 * jsdom est l'environnement unique : tout test admin porte sur un rendu ou sur
 * du DOM (thème, navigation), il n'y a aucun test « node » à servir.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@contracts": fileURLToPath(new URL("../../packages/contracts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    globals: false,
    include: ["src/**/*.test.{ts,tsx}", "tests/**/*.test.{ts,tsx}"],
    setupFiles: ["./tests/setup.ts"],
    restoreMocks: true,
  },
});

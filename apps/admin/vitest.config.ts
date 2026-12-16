import { fileURLToPath, URL } from "node:url";

import { defineConfig } from "vitest/config";

/**
 * Suite de tests de l'application admin, isolée de la suite du site :
 * la CI valide `site` et `admin` dans deux jobs distincts (cahier §70).
 * jsdom est l'environnement unique : tout test admin porte sur un rendu ou sur
 * du DOM (thème, navigation), il n'y a aucun test « node » à servir.
 *
 * `src-tauri/*.test.ts` couvre le pont natif (commandes IPC, erreurs) et les
 * garde-fous de `tauri.conf.json` ; `src-tauri/src` et `target` restent hors
 * périmètre, Vitest ne voit que les fichiers `.test.ts` de premier niveau.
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
    // L'isolation par fichier est le réglage par défaut et y reste : avec une
    // centaine de fichiers, un environnement jsdom partagé dégrade les timers
    // et fait échouer des tests au hasard de l'ordre d'exécution. Une suite
    // instable est pire qu'une suite lente. vmThreads conserve l'isolation en
    // réutilisant l'environnement par worker, et le parallélisme est borné :
    // huit workers jsdom saturent le CPU et font dépasser les délais des
    // tests d'intégration qui saisissent des formulaires lettre à lettre.
    isolate: true,
    pool: "vmThreads",
    // Vitest 5 : `maxWorkers` remplace `maxThreads`. Quatre workers jsdom
    // suffisent à saturer huit cœurs ; au-delà, les tests d'intégration qui
    // saisissent des formulaires lettre à lettre dépassent leur délai.
    maxWorkers: 4,
    testTimeout: 20000,
    globals: false,
    include: ["src/**/*.test.{ts,tsx}", "tests/**/*.test.{ts,tsx}", "src-tauri/*.test.ts"],
    setupFiles: ["./tests/setup.ts"],
    restoreMocks: true,
  },
});

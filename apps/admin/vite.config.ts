import { fileURLToPath, URL } from "node:url";

import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

/**
 * Configuration Vite de l'application admin.
 * Alias alignés sur le tsconfig : l'écran importe `@/`, le contrat partagé
 * s'importe par `@contracts/` — jamais par un chemin relatif qui traverse
 * l'arborescence du site public.
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@contracts": fileURLToPath(new URL("../../packages/contracts", import.meta.url)),
    },
  },
  server: {
    // Le site Next occupe 3000 : l'admin démarre sur son propre port.
    port: 5173,
    strictPort: false,
  },
  build: {
    outDir: "dist",
    sourcemap: false,
    // Un admin chargé depuis un sous-domaine privé n'a pas besoin d'emporter
    // les sources : le rapport de taille reste lisible dans la CI.
    reportCompressedSize: true,
  },
});

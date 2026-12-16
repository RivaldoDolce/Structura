import { createHash } from "node:crypto";
import { fileURLToPath, URL } from "node:url";

import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import type { Plugin } from "vite";
import { defineConfig } from "vite";

/**
 * Empreinte des ressources locales de la page HTML.
 *
 * Le shell Tauri applique une CSP qui refuse tout script en ligne. Le seul
 * script en ligne légitime est la pose du thème, exécutée avant le bundle
 * pour éviter un clignotement. Le compiler en `sha256-…` évite de recourir à
 * `'unsafe-inline'`, qui autoriserait n'importe quelle injection.
 */
function empreintesScriptsEnLigne(): Plugin {
  return {
    name: "structura:empreintes-scripts-en-ligne",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const blocs = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
        if (blocs.length === 0) {
          return html;
        }

        const empreintes = blocs.map(
          (bloc) =>
            `'sha256-${createHash("sha256")
              .update(bloc[1] ?? "", "utf8")
              .digest("base64")}'`,
        );

        const balise = `<meta http-equiv="Content-Security-Policy" content="script-src 'self' ${empreintes.join(
          " ",
        )}" />`;

        return html.includes("<head>")
          ? html.replace("<head>", `<head>\n    ${balise}`)
          : `${balise}\n${html}`;
      },
    },
  };
}

/**
 * Configuration Vite de l'application admin.
 *
 * Alias alignés sur le tsconfig : l'écran importe `@/`, le contrat partagé
 * s'importe par `@contracts/` — jamais par un chemin relatif qui traverse
 * l'arborescence du site public.
 *
 * `envPrefix` est restreint à `VITE_` : une variable arbitraire du fichier
 * `.env` ne peut pas être inlinée dans le bundle par accident. Les valeurs du
 * shell Tauri (`STRUCTURA_*`) restent côté Rust et ne sont jamais exposées au
 * WebView.
 *
 * Le port est fixe (`strictPort`) parce que `tauri.conf.json` déclare
 * `http://localhost:5173` comme seule origine de développement autorisée.
 */
export default defineConfig({
  plugins: [react(), tailwindcss(), empreintesScriptsEnLigne()],
  envPrefix: "VITE_",
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@contracts": fileURLToPath(new URL("../../packages/contracts", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  build: {
    outDir: "dist",
    // Une application native n'a pas besoin d'emporter ses sources : les
    // fichiers laissent fuiter des chemins de poste et du code interne.
    sourcemap: false,
    reportCompressedSize: true,
  },
});

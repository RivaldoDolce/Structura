import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "dist/**",
      "node_modules/**",
      // Shell natif : il a sa propre chaîne d'outils (cargo, tauri).
      "src-tauri/target/**",
      "src-tauri/gen/**",
      "src-tauri/src/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "prefer-const": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
  {
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    // Ponts natifs : exécutés dans le WebView en production, pilotés depuis
    // Node pendant les tests. Les deux jeux de globales y sont légitimes.
    files: ["src-tauri/*.ts"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    files: ["*.config.ts", "tests/**/*.ts"],
    languageOptions: { globals: { ...globals.node } },
  }
);

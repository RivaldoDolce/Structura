import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

// Next.js 16 fournit des configurations plates natives : le pont FlatCompat
// n est plus necessaire et provoquait une erreur de structure circulaire.
const configuration = [
  ...nextVitals,
  ...nextTypeScript,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "prefer-const": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
  {
    // `apps/` est un projet autonome (Vite) avec sa propre config ESLint et son
    // propre script `lint` : la configuration racine ne doit pas le balayer,
    // sinon `eslint .` remonte des erreurs qui ne sont pas les notres.
    ignores: [".next/**", "coverage/**", "playwright-report/**", "test-results/**", "apps/**"],
  },
];

export default configuration;

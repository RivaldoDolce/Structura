import { defineConfig } from "vitest/config";
import path from "path";

const includeBackend = ["src/**/*.test.{ts,tsx}", "tests/unit/**/*.test.{ts,tsx}"];
const excludeFrontend = ["src/frontend/**", "**/node_modules/**", ".next/**"];

export default defineConfig({
  // Transforme JSX sans import React explicite, comme le fait Next.js.
  esbuild: { jsx: "automatic" },
  test: {
    // Vitest 5 a supprime `environmentMatchGlobs` : deux projets explicites
    // garantissent un environnement node pour le backend et jsdom pour l UI.
    projects: [
      {
        test: {
          name: "backend",
          environment: "node",
          globals: true,
          include: includeBackend,
          exclude: excludeFrontend,
          setupFiles: ["./tests/setup.ts"],
        },
      },
      {
        test: {
          name: "frontend",
          environment: "jsdom",
          globals: true,
          include: ["src/frontend/**/*.test.{ts,tsx}"],
          setupFiles: ["./tests/setup.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/backend/**/*.ts", "src/shared/**/*.ts"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/**/*.d.ts"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@/app": path.resolve(__dirname, "./src/app"),
      "@/frontend": path.resolve(__dirname, "./src/frontend"),
      "@/backend": path.resolve(__dirname, "./src/backend"),
      "@/shared": path.resolve(__dirname, "./src/shared"),
    },
  },
});

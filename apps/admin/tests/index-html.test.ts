import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { CLE_STOCKAGE_THEME } from "@/hooks/use-theme";

/**
 * `index.html` porte le thème avant que le bundle ne se charge : son script
 * duplique donc une information contenue dans `useTheme`. Cette duplication
 * est nécessaire — elle ne peut pas être évitée sans flash — mais elle doit
 * rester vérifiable, sinon les deux côtés divergent en silence et l'écran
 * clignote au chargement.
 */
const CHEMIN_INDEX = existsSync(resolve(process.cwd(), "apps/admin/index.html"))
  ? resolve(process.cwd(), "apps/admin/index.html")
  : resolve(process.cwd(), "index.html");
const DOCUMENT = readFileSync(CHEMIN_INDEX, "utf8");

describe("index.html du back-office", () => {
  it("pose le thème avec la même clé de stockage que le hook", () => {
    expect(DOCUMENT).toContain(`"${CLE_STOCKAGE_THEME}"`);
  });

  it("suit la préférence système quand aucun choix n'est enregistré", () => {
    expect(DOCUMENT).toContain("(prefers-color-scheme: dark)");
  });

  it("écrit l'attribut que la feuille de style sélectionne", () => {
    expect(DOCUMENT).toContain("dataset.theme");
    expect(DOCUMENT).toContain('"dark"');
    expect(DOCUMENT).toContain('"light"');
  });

  it("retombe sur le thème clair si le stockage est refusé", () => {
    expect(DOCUMENT).toContain("catch");
    expect(DOCUMENT).toMatch(/catch[\s\S]*dataset\.theme = "light"/);
  });

  it("interdit l'indexation d'une application privée", () => {
    expect(DOCUMENT).toContain('name="robots"');
    expect(DOCUMENT).toMatch(/content="[^"]*noindex/);
  });

  it("déclare la langue et la zone d'affichage, sans charset implicite", () => {
    expect(DOCUMENT).toContain('lang="fr"');
    expect(DOCUMENT).toContain('name="viewport"');
    expect(DOCUMENT).toContain('charset="utf-8"');
  });
});

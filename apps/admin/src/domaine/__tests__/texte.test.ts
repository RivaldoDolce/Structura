import { describe, expect, it } from "vitest";

import { normaliserComparaison, slugifier } from "../texte";

/**
 * Le helper de texte est la seule écriture de la translittération : sections,
 * contenus et recherche s'y réfèrent. Ces tests le tiennent donc pour ce qu'il
 * est — une primitive, pas un détail d'implémentation.
 */
describe("texte", () => {
  describe("slugifier", () => {
    it("décompose les accents et les ligatures françaises", () => {
      expect(slugifier("Étude de l'œuvre à l'atelier", 80)).toBe("etude-de-l-oeuvre-a-l-atelier");
      expect(slugifier("Cœur & âme", 80)).toBe("coeur-ame");
    });

    it("sépare les mots et retire les séparateurs de bord", () => {
      expect(slugifier("  Tables   sur mesure ! ", 80)).toBe("tables-sur-mesure");
    });

    it("tronque sans laisser de tiret final", () => {
      const long = "a".repeat(11) + " " + "b";
      expect(slugifier(long, 12)).toBe("a".repeat(11));
      expect(slugifier(long, 12).endsWith("-")).toBe(false);
    });

    it("rend une chaîne vide quand aucun caractère latin ne subsiste", () => {
      expect(slugifier("日本語", 80)).toBe("");
      expect(slugifier("", 80)).toBe("");
    });
  });

  describe("normaliserComparaison", () => {
    it("ignore la casse et les accents", () => {
      expect(normaliserComparaison("ÉBÈNE")).toBe("ebene");
      expect(normaliserComparaison("Fondations")).toBe("fondations");
    });
  });
});

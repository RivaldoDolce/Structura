import { describe, expect, it } from "vitest";

import { ratioContraste } from "../contraste";

/**
 * Le contraste est la seule exigence d'accessibilité que l'on peut mesurer
 * sans instrument externe : ces calculs alimentent directement le test des
 * tokens, qui refuse toute couleur qui glisserait sous le seuil AA.
 */
describe("ratio de contraste WCAG", () => {
  it("donne le maximum théorique entre noir et blanc", () => {
    expect(ratioContraste("#ffffff", "#000000")).toBeCloseTo(21, 1);
  });

  it("donne 1 pour deux couleurs identiques", () => {
    expect(ratioContraste("#1a3fa0", "#1a3fa0")).toBe(1);
  });

  it("accepte la forme raccourcie d'hexadécimal", () => {
    expect(ratioContraste("#abc", "#aabbcc")).toBe(1);
  });

  it("reste symétrique : l'ordre des couleurs ne change rien", () => {
    expect(ratioContraste("#1a3fa0", "#ffffff")).toBe(ratioContraste("#ffffff", "#1a3fa0"));
  });

  it("rejette une valeur qui n'est pas une couleur", () => {
    expect(() => ratioContraste("bleu", "#ffffff")).toThrow();
    expect(() => ratioContraste("#12345g", "#ffffff")).toThrow();
  });

  it("mesure l'accent de marque sur blanc au-dessus du seuil AA", () => {
    // #1a3fa0 = steel-encre, accent clair du site public (cahier §44).
    expect(ratioContraste("#1a3fa0", "#ffffff")).toBeCloseTo(9.3, 1);
  });
});

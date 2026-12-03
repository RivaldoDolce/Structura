import { describe, expect, it } from "vitest";

import { entreeActive } from "../correspondance";

/**
 * Quelle entrée de navigation est active pour un chemin donné.
 *
 * Le cas qui a fait écrire ce test : `/structure/sections/:id/categories`
 * commençait comme `/structure/sections`, donc la sidebar éclairait
 * « Sections » pendant que l'opérateur était dans les catégories d'une
 * section. Un module éclairé à la place d'un autre n'est pas un détail
 * d'affichage : l'opérateur ne sait plus où il est.
 *
 * La règle est donc la spécificité, pas l'antériorité : la route déclarée la
 * plus proche du chemin gagne, segments littéraux avant segments paramétrés.
 */
const UUID = "9f1e2d3a-0001-4c5d-8e9f-000000000001";

describe("entreeActive", () => {
  it("éclaire l'accueil sur la racine, et elle seule", () => {
    expect(entreeActive("/admin")).toBe("dashboard");
    expect(entreeActive("/admin/")).toBe("dashboard");
    expect(entreeActive("/admin/leads")).not.toBe("dashboard");
  });

  it("suit un module sur ses écrans de détail", () => {
    expect(entreeActive("/admin/leads")).toBe("leads");
    expect(entreeActive(`/admin/leads/${UUID}`)).toBe("leads");
    expect(entreeActive("/admin/leads/nouveau")).toBe("leads");
    expect(entreeActive(`/admin/chantiers/${UUID}`)).toBe("chantiers");
    expect(entreeActive(`/admin/catalogue/plans/${UUID}`)).toBe("plans");
  });

  it("donne les catégories d'une section au module catégories", () => {
    // Le défaut corrigé : « Sections » ne doit pas voler la place.
    expect(entreeActive(`/admin/structure/sections/${UUID}/categories`)).toBe("categories");
    expect(entreeActive(`/admin/structure/sections/${UUID}/categories/${UUID}`)).toBe("categories");
    expect(entreeActive(`/admin/structure/sections/${UUID}/categories/nouvelle`)).toBe(
      "categories"
    );
  });

  it("laisse l'édition d'une section au module sections", () => {
    expect(entreeActive("/admin/structure/sections")).toBe("sections");
    expect(entreeActive(`/admin/structure/sections/${UUID}`)).toBe("sections");
    expect(entreeActive("/admin/structure/sections/nouvelle")).toBe("sections");
  });

  it("ne confond pas les voisins de préfixe", () => {
    expect(entreeActive("/admin/contenus")).toBe("contenus");
    expect(entreeActive("/admin/contenu/medias")).toBe("medias");
    expect(entreeActive("/admin/contenu/portfolio")).toBe("portfolio");
  });

  it("reste muet sur une adresse hors navigation", () => {
    expect(entreeActive("/admin/et-si-ca-n-existe-pas")).toBeNull();
    expect(entreeActive("/ailleurs")).toBeNull();
  });
});

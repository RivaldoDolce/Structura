import { describe, expect, it } from "vitest";

import { auMoinsUneAction, capacitesContenus } from "../capacites";

/**
 * Les capacités sont dérivées du catalogue partagé, jamais recopiées : ces
 * tests vérifient la traduction rôle → gestes, pas la matrice elle-même.
 */
describe("capacitesContenus", () => {
  it("accorde tous les gestes à l'administrateur", () => {
    expect(capacitesContenus("ADMIN")).toEqual({
      lire: true,
      creer: true,
      modifier: true,
      publier: true,
      archiver: true,
    });
  });

  it("laisse le chef de projet en lecture seule", () => {
    expect(capacitesContenus("CHEF_DE_PROJET")).toEqual({
      lire: true,
      creer: false,
      modifier: false,
      publier: false,
      archiver: false,
    });
  });

  it("ne donne rien au client", () => {
    expect(capacitesContenus("CLIENT")).toEqual({
      lire: false,
      creer: false,
      modifier: false,
      publier: false,
      archiver: false,
    });
  });
});

describe("auMoinsUneAction", () => {
  it("reste faux quand aucun geste n'est possible", () => {
    expect(
      auMoinsUneAction({ lire: true, creer: false, modifier: false, publier: false, archiver: false })
    ).toBe(false);
  });

  it("devient vrai dès qu'un geste est possible", () => {
    expect(
      auMoinsUneAction({ lire: true, creer: false, modifier: false, publier: true, archiver: false })
    ).toBe(true);
  });
});

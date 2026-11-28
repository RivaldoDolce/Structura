import { describe, expect, it } from "vitest";

import {
  actionsTachePossibles,
  auMoinsUneLecture,
  capacitesChantiers,
} from "../capacites";

/**
 * Les capacités des chantiers séparent l’opérationnel de la finance.
 * Le chef de projet conduit le chantier sans jamais voir les dépenses.
 */
describe("capacités des chantiers", () => {
  it("donne tous les gestes à un administrateur", () => {
    expect(capacitesChantiers("ADMIN")).toEqual({
      lire: true,
      modifierChantier: true,
      lireTaches: true,
      creerTache: true,
      modifierTache: true,
      voirFinance: true,
    });
  });

  it("donne l’opérationnel au chef de projet sans la finance", () => {
    const capacites = capacitesChantiers("CHEF_DE_PROJET");

    expect(capacites.lire).toBe(true);
    expect(capacites.modifierChantier).toBe(true);
    expect(capacites.creerTache).toBe(true);
    expect(capacites.modifierTache).toBe(true);
    expect(capacites.voirFinance).toBe(false);
    expect(actionsTachePossibles(capacites)).toBe(true);
  });

  it("ferme tout au client", () => {
    const capacites = capacitesChantiers("CLIENT");

    expect(capacites.lire).toBe(false);
    expect(capacites.voirFinance).toBe(false);
    expect(auMoinsUneLecture(capacites)).toBe(false);
    expect(actionsTachePossibles(capacites)).toBe(false);
  });

  it("distingue la lecture de l’action sur les tâches", () => {
    const lectureSeule = { ...capacitesChantiers("ADMIN"), modifierTache: false };

    expect(actionsTachePossibles(lectureSeule)).toBe(false);
  });
});

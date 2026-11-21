import { describe, expect, it } from "vitest";

import { actionsLignePossibles, auMoinsUneAction, capacitesPlans } from "../capacites";

/**
 * Les capacités du catalogue sont dérivées des permissions, une seule fois.
 * La liste, le formulaire et chaque ligne de table les lisent ensuite : une
 * divergence afficherait un geste que le service refusera.
 */
describe("capacités des plans", () => {
  it("donne tous les gestes à un administrateur", () => {
    const capacites = capacitesPlans("ADMIN");

    expect(capacites).toEqual({
      lire: true,
      creer: true,
      modifier: true,
      publier: true,
      archiver: true,
      lireMedias: true,
    });
  });

  it("laisse le chef de projet en lecture, médiathèque comprise", () => {
    const capacites = capacitesPlans("CHEF_DE_PROJET");

    expect(capacites.lire).toBe(true);
    expect(capacites.lireMedias).toBe(true);
    expect(capacites.creer).toBe(false);
    expect(capacites.modifier).toBe(false);
    expect(capacites.publier).toBe(false);
    expect(capacites.archiver).toBe(false);
  });

  it("ferme tout au client", () => {
    const capacites = capacitesPlans("CLIENT");

    expect(capacites.lire).toBe(false);
    expect(auMoinsUneAction(capacites)).toBe(false);
    expect(actionsLignePossibles(capacites)).toBe(false);
  });

  it("distingue la création des actions de ligne", () => {
    const lectureSeule = capacitesPlans("CHEF_DE_PROJET");
    const creationSeule = { ...lectureSeule, creer: true };

    expect(auMoinsUneAction(creationSeule)).toBe(true);
    expect(actionsLignePossibles(creationSeule)).toBe(false);
    expect(actionsLignePossibles(capacitesPlans("ADMIN"))).toBe(true);
  });
});

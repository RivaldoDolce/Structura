import { describe, expect, it } from "vitest";

import {
  actionsLignePossibles,
  auMoinsUneAction,
  capacitesDevis,
} from "../capacites";

/**
 * Les capacités des devis sont dérivées des permissions, une seule fois.
 * Le cycle commercial suit `devis.publish` ; le chef de projet consulte sans
 * engager l'entreprise.
 */
describe("capacités des devis", () => {
  it("donne tous les gestes à un administrateur", () => {
    expect(capacitesDevis("ADMIN")).toEqual({
      lire: true,
      creer: true,
      modifier: true,
      gererStatut: true,
      lireMedias: true,
      lireLeads: true,
    });
  });

  it("laisse le chef de projet en lecture seule, sans gestion de statut", () => {
    const capacites = capacitesDevis("CHEF_DE_PROJET");

    expect(capacites.lire).toBe(true);
    expect(capacites.lireMedias).toBe(true);
    expect(capacites.lireLeads).toBe(true);
    expect(capacites.creer).toBe(false);
    expect(capacites.modifier).toBe(false);
    expect(capacites.gererStatut).toBe(false);
  });

  it("ferme tout au client", () => {
    const capacites = capacitesDevis("CLIENT");

    expect(capacites.lire).toBe(false);
    expect(auMoinsUneAction(capacites)).toBe(false);
    expect(actionsLignePossibles(capacites)).toBe(false);
  });

  it("distingue la création des actions de ligne", () => {
    const lectureSeule = capacitesDevis("CHEF_DE_PROJET");
    const creationSeule = { ...lectureSeule, creer: true };

    expect(auMoinsUneAction(creationSeule)).toBe(true);
    expect(actionsLignePossibles(creationSeule)).toBe(false);
    expect(actionsLignePossibles(capacitesDevis("ADMIN"))).toBe(true);
  });
});

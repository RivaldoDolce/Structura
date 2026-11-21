import { describe, expect, it } from "vitest";

import { actionsLignePossibles, auMoinsUneAction, capacitesPortfolio } from "../capacites";

/**
 * La matrice des capacités est le seul endroit où l'écran décide d'afficher un
 * geste. Un décalage avec les permissions du contrat afficherait un bouton que
 * le service refusera — ou cacherait un geste autorisé.
 */
describe("capacités du portfolio", () => {
  it("donne tous les gestes à l'administrateur", () => {
    const capacites = capacitesPortfolio("ADMIN");

    expect(capacites).toEqual({
      lire: true,
      creer: true,
      modifier: true,
      publier: true,
      archiver: true,
      lireMedias: true,
      lireContenus: true,
    });
    expect(auMoinsUneAction(capacites)).toBe(true);
    expect(actionsLignePossibles(capacites)).toBe(true);
  });

  it("laisse le chef de projet lire, sans aucun geste d'écriture", () => {
    const capacites = capacitesPortfolio("CHEF_DE_PROJET");

    expect(capacites.lire).toBe(true);
    expect(capacites.lireMedias).toBe(true);
    expect(capacites.lireContenus).toBe(true);
    expect(capacites.creer).toBe(false);
    expect(capacites.modifier).toBe(false);
    expect(capacites.publier).toBe(false);
    expect(capacites.archiver).toBe(false);
    expect(auMoinsUneAction(capacites)).toBe(false);
    expect(actionsLignePossibles(capacites)).toBe(false);
  });

  it("ne donne rien au client", () => {
    const capacites = capacitesPortfolio("CLIENT");

    expect(capacites.lire).toBe(false);
    expect(capacites.creer).toBe(false);
    expect(capacites.modifier).toBe(false);
    expect(capacites.publier).toBe(false);
    expect(capacites.archiver).toBe(false);
    expect(capacites.lireMedias).toBe(false);
    expect(capacites.lireContenus).toBe(false);
    expect(auMoinsUneAction(capacites)).toBe(false);
  });

  it("distingue créer d'une action de ligne", () => {
    const creationSeule = {
      ...capacitesPortfolio("ADMIN"),
      modifier: false,
      publier: false,
      archiver: false,
    };

    expect(auMoinsUneAction(creationSeule)).toBe(true);
    expect(actionsLignePossibles(creationSeule)).toBe(false);
  });
});

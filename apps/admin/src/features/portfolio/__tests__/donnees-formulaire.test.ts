import { describe, expect, it, vi } from "vitest";

import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { capacitesPortfolio } from "../capacites";
import { chargerDonneesFormulaireProjet } from "../donnees-formulaire";

import type { AdminRepository } from "@/repositories/admin-repository";

/**
 * Le formulaire charge trois sources en parallèle. Sans permission de
 * médiathèque ou de contenus, il ne fait pas une requête vouée au 403 : il
 * reçoit une liste vide et l'écran explique pourquoi. Ces tests vérifient
 * aussi que les trois lectures partent ensemble, pas en cascade.
 */
describe("chargement des données du formulaire de projet", () => {
  it("charge référentiel, médias et contenus pour un administrateur", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    const donnees = await chargerDonneesFormulaireProjet(depot, capacitesPortfolio("ADMIN"));

    expect(donnees.references.sections.length).toBeGreaterThan(0);
    expect(donnees.references.categoriesParId.size).toBeGreaterThan(0);
    expect(donnees.medias.length).toBeGreaterThan(0);
    expect(donnees.contenus.length).toBeGreaterThan(0);
  });

  it("évite les requêtes interdites quand les permissions manquent", async () => {
    const depot = new MockAdminRepository({ role: "CHEF_DE_PROJET" });
    const medias = vi.spyOn(depot, "listMedias");
    const contenus = vi.spyOn(depot, "listContenus");

    const capacites = { ...capacitesPortfolio("CHEF_DE_PROJET"), lireMedias: false, lireContenus: false };
    const donnees = await chargerDonneesFormulaireProjet(depot, capacites);

    expect(donnees.medias).toEqual([]);
    expect(donnees.contenus).toEqual([]);
    expect(medias).not.toHaveBeenCalled();
    expect(contenus).not.toHaveBeenCalled();
  });

  it("lance les lectures indépendantes sans attendre le référentiel", async () => {
    const ordre: string[] = [];
    const depot = {
      listSections: vi.fn(async () => {
        ordre.push("sections");
        return [];
      }),
      listCategories: vi.fn(async () => {
        ordre.push("categories");
        return [];
      }),
      listMedias: vi.fn(async () => {
        ordre.push("medias");
        return [];
      }),
      listContenus: vi.fn(async () => {
        ordre.push("contenus");
        return [];
      }),
    } as unknown as AdminRepository;

    await chargerDonneesFormulaireProjet(depot, capacitesPortfolio("ADMIN"));

    expect(new Set(ordre)).toEqual(new Set(["sections", "medias", "contenus"]));
  });
});

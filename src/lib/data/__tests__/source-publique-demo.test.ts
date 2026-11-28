import { describe, expect, it } from "vitest";

import {
  BIENS_IMMOBILIERS_PUBLICS_DEMO,
  CATEGORIES_PUBLIQUES_DEMO,
  PLANS_PUBLICS_DEMO,
  PROJETS_PORTFOLIO_PUBLICS_DEMO,
  SECTIONS_PUBLIQUES_DEMO,
} from "../source-publique-demo";

describe("Source publique de démonstration", () => {
  it("garde des références et identifiants uniques dans chaque collection", () => {
    const referencesPlans = PLANS_PUBLICS_DEMO.map((plan) => plan.reference);
    const referencesBiens = BIENS_IMMOBILIERS_PUBLICS_DEMO.map((bien) => bien.reference);
    const identifiantsProjets = PROJETS_PORTFOLIO_PUBLICS_DEMO.map((projet) => projet.id);
    const slugsProjets = PROJETS_PORTFOLIO_PUBLICS_DEMO.map((projet) => projet.slug);
    const identifiantsSections = SECTIONS_PUBLIQUES_DEMO.map((section) => section.id);
    const identifiantsCategories = CATEGORIES_PUBLIQUES_DEMO.map(
      (categorie) => categorie.id
    );

    expect(new Set(referencesPlans).size).toBe(referencesPlans.length);
    expect(new Set(referencesBiens).size).toBe(referencesBiens.length);
    expect(new Set(identifiantsProjets).size).toBe(identifiantsProjets.length);
    expect(new Set(slugsProjets).size).toBe(slugsProjets.length);
    expect(new Set(identifiantsSections).size).toBe(identifiantsSections.length);
    expect(new Set(identifiantsCategories).size).toBe(identifiantsCategories.length);
  });

  it("rattache chaque catégorie à une section et à un parent de la même section", () => {
    const sections = new Set(SECTIONS_PUBLIQUES_DEMO.map((section) => section.id));
    const categories = new Map(
      CATEGORIES_PUBLIQUES_DEMO.map((categorie) => [categorie.id, categorie])
    );

    for (const categorie of CATEGORIES_PUBLIQUES_DEMO) {
      expect(sections.has(categorie.sectionId)).toBe(true);

      if (categorie.parentId !== null) {
        const parent = categories.get(categorie.parentId);
        expect(parent).toBeDefined();
        expect(parent?.sectionId).toBe(categorie.sectionId);
        expect(parent?.id).not.toBe(categorie.id);
      }
    }
  });
});

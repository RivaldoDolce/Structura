import { describe, expect, it } from "vitest";

import {
  trouverPlan,
  listPlansPublies,
  listBiensImmobilierPublies,
  listProjetsPortfolioPublies,
  listSectionsPubliees,
  type PlanPublic,
  type BienImmobilierPublic,
} from "../magasin-public";

/**
 * Magasin public en lecture seule : les pages du site Next lisent les données
 * de l'admin via ce magasin. En Phase 6, il sera remplacé par des appels API.
 * Les tests sont écrits d'abord (TDD).
 */

describe("Plans publics", () => {
  it("liste les plans publiés", () => {
    const plans = listPlansPublies();
    expect(plans.length).toBeGreaterThan(0);
    for (const plan of plans) {
      expect(plan.publie).toBe(true);
    }
  });

  it("trouve un plan par référence", () => {
    const plan = trouverPlan("ST-VILLA-R1-PAD");
    expect(plan).toBeDefined();
    expect(plan?.reference).toBe("ST-VILLA-R1-PAD");
    expect(plan?.titre).toBe("Villa R+1 patio padouk");
  });

  it("retourne undefined pour une référence inconnue", () => {
    expect(trouverPlan("INCONNUE")).toBeUndefined();
  });
});

describe("Biens immobiliers publics", () => {
  it("liste les biens publiés", () => {
    const biens = listBiensImmobilierPublies();
    expect(biens.length).toBeGreaterThan(0);
    for (const bien of biens) {
      expect(bien.publie).toBe(true);
    }
  });
});

describe("Projets portfolio publics", () => {
  it("liste les projets publiés", () => {
    const projets = listProjetsPortfolioPublies();
    expect(projets.length).toBeGreaterThan(0);
    for (const projet of projets) {
      expect(projet.publie).toBe(true);
    }
  });
});

describe("Sections publiques", () => {
  it("liste les sections publiées", () => {
    const sections = listSectionsPubliees();
    expect(sections.length).toBeGreaterThan(0);
    for (const section of sections) {
      expect(section.publie).toBe(true);
    }
  });
});

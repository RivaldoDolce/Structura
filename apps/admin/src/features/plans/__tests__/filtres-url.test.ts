import { describe, expect, it } from "vitest";

import {
  ecrireFiltresPlans,
  filtresPlansActifs,
  lireFiltresPlans,
} from "../filtres-url";

import { FILTRES_PLANS_VIDES } from "@/schemas/plan";

/**
 * Une adresse est une entrée hostile : collée, recopiée, retouchée à la main.
 * La lecture reste totale — un filtre inconnu est ignoré, jamais une page qui
 * refuse de s'ouvrir — et l'écriture n'ajoute aucun défaut.
 */
describe("filtres d'adresse des plans", () => {
  it("lit une sélection complète", () => {
    expect(lireFiltresPlans("?q=villa&type=duplex&statut=PUBLIE")).toEqual({
      recherche: "villa",
      type: "duplex",
      statut: "PUBLIE",
    });
  });

  it("ignore un type ou un statut inconnu au lieu d'échouer", () => {
    expect(lireFiltresPlans("?type=chateau&statut=EN_LIGNE")).toEqual(FILTRES_PLANS_VIDES);
  });

  it("tronque une recherche démesurée", () => {
    expect(lireFiltresPlans(`?q=${"a".repeat(400)}`).recherche).toHaveLength(120);
  });

  it("écrit uniquement les filtres réellement posés", () => {
    expect(ecrireFiltresPlans(FILTRES_PLANS_VIDES)).toBe("");
    expect(
      ecrireFiltresPlans({ recherche: "  villa  ", type: "villa", statut: null })
    ).toBe("?q=villa&type=villa");
    expect(ecrireFiltresPlans({ recherche: "", type: null, statut: "ARCHIVE" })).toBe(
      "?statut=ARCHIVE"
    );
  });

  it("fait l'aller-retour sans perdre la sélection", () => {
    const filtres = { recherche: "immeuble r+4", type: "immeuble" as const, statut: null };

    expect(lireFiltresPlans(ecrireFiltresPlans(filtres))).toEqual(filtres);
  });

  it("reconnaît une sélection active, y compris une recherche d'espaces", () => {
    expect(filtresPlansActifs(FILTRES_PLANS_VIDES)).toBe(false);
    expect(filtresPlansActifs({ ...FILTRES_PLANS_VIDES, recherche: "   " })).toBe(false);
    expect(filtresPlansActifs({ ...FILTRES_PLANS_VIDES, recherche: "villa" })).toBe(true);
    expect(filtresPlansActifs({ ...FILTRES_PLANS_VIDES, type: "villa" })).toBe(true);
    expect(filtresPlansActifs({ ...FILTRES_PLANS_VIDES, statut: "PUBLIE" })).toBe(true);
  });
});

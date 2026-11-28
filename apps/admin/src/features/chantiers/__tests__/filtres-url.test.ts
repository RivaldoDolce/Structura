import { describe, expect, it } from "vitest";

import {
  ecrireFiltresChantiers,
  filtresChantiersActifs,
  lireFiltresChantiers,
} from "../filtres-url";

/**
 * Les filtres de chantiers vivent dans l’adresse. Une valeur inconnue retombe
 * sur « toutes les phases » et une recherche trop longue est tronquée, pour
 * qu’une URL retouchée ne casse jamais la supervision.
 */
describe("filtres URL des chantiers", () => {
  it("lit une adresse complète", () => {
    expect(lireFiltresChantiers("?q=biyem&phase=FONDATIONS")).toEqual({
      recherche: "biyem",
      phase: "FONDATIONS",
    });
  });

  it("ignore une phase inconnue et tronque la recherche", () => {
    expect(lireFiltresChantiers("?phase=INCONNUE")).toEqual({
      recherche: "",
      phase: null,
    });
    expect(lireFiltresChantiers(`?q=${"a".repeat(300)}`).recherche).toHaveLength(
      120
    );
  });

  it("n’écrit aucun défaut et reste stable en aller-retour", () => {
    expect(ecrireFiltresChantiers({ recherche: "  ", phase: null })).toBe("");

    const ecrit = ecrireFiltresChantiers({
      recherche: "villa",
      phase: "ELEVATION",
    });
    expect(lireFiltresChantiers(ecrit)).toEqual({
      recherche: "villa",
      phase: "ELEVATION",
    });
  });

  it("dit si un filtre est réellement actif", () => {
    expect(filtresChantiersActifs({ recherche: "", phase: null })).toBe(false);
    expect(
      filtresChantiersActifs({ recherche: "", phase: "LIVRAISON" })
    ).toBe(true);
    expect(
      filtresChantiersActifs({ recherche: "diaw", phase: null })
    ).toBe(true);
  });
});

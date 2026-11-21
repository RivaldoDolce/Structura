import { describe, expect, it } from "vitest";

import { ecrireFiltresProduits, filtresProduitsActifs, lireFiltresProduits } from "../filtres-url";

import type { FiltresProduits } from "@/schemas/ebenisterie";

const VIDES: FiltresProduits = {
  recherche: "",
  essence: null,
  statut: null,
};

describe("lireFiltresProduits", () => {
  it("donne les filtres vides pour une adresse vide", () => {
    expect(lireFiltresProduits("")).toEqual(VIDES);
  });

  it("ignore les valeurs d'essence inconnues", () => {
    expect(lireFiltresProduits("?essence=acier")).toEqual(VIDES);
  });

  it("ignore les valeurs de statut inconnues", () => {
    expect(lireFiltresProduits("?statut=inconnu")).toEqual(VIDES);
  });

  it("lit recherche, essence et statut", () => {
    expect(lireFiltresProduits("?q=padouk&essence=padouk&statut=PUBLIE")).toEqual({
      recherche: "padouk",
      essence: "padouk",
      statut: "PUBLIE",
    });
  });

  it("tronque une recherche trop longue", () => {
    const longue = "a".repeat(250);
    expect(lireFiltresProduits(`?q=${longue}`).recherche.length).toBe(120);
  });
});

describe("ecrireFiltresProduits", () => {
  it("écrit une chaîne vide pour des filtres vides", () => {
    expect(ecrireFiltresProduits(VIDES)).toBe("");
  });

  const FILTRES: FiltresProduits = {
    recherche: " console ",
    essence: "iroko",
    statut: "ARCHIVE",
  };

  it("écrit les trois filtres", () => {
    expect(ecrireFiltresProduits(FILTRES)).toBe("?q=console&essence=iroko&statut=ARCHIVE");
  });

  it("ne write pas les valeurs nulles", () => {
    expect(ecrireFiltresProduits({ ...VIDES, essence: "ebene" })).toBe("?essence=ebene");
  });
});

describe("filtresProduitsActifs", () => {
  it("est faux pour des filtres vides", () => {
    expect(filtresProduitsActifs(VIDES)).toBe(false);
  });

  it("est vrai dès qu'un filtre porte une valeur", () => {
    expect(filtresProduitsActifs({ ...VIDES, recherche: "  x  " })).toBe(true);
    expect(filtresProduitsActifs({ ...VIDES, essence: "ayous" })).toBe(true);
    expect(filtresProduitsActifs({ ...VIDES, statut: "BROUILLON" })).toBe(true);
  });
});
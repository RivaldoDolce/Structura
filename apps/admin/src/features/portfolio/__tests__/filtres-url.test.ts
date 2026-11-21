import { describe, expect, it } from "vitest";

import { FILTRES_PROJETS_VIDES } from "@/schemas/portfolio";

import {
  ecrireFiltresProjets,
  filtresProjetsActifs,
  lireFiltresProjets,
} from "../filtres-url";

/**
 * Les filtres du portfolio vivent dans l'adresse. Une URL est une entrée
 * hostile : collée, recopiée, retouchée à la main. La lecture doit être totale
 * — jamais d'exception, jamais de filtre impossible — et l'écriture ne doit
 * pas inventer de défaut.
 */
describe("filtres d'URL du portfolio", () => {
  it("lit une adresse vide comme une sélection vide", () => {
    expect(lireFiltresProjets("")).toEqual(FILTRES_PROJETS_VIDES);
  });

  it("lit les quatre filtres quand ils sont valides", () => {
    expect(
      lireFiltresProjets(
        "?q=villa&section=8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03&categorie=a1b2c3d4-1111-4aaa-8aaa-111111111111&statut=PUBLIE"
      )
    ).toEqual({
      recherche: "villa",
      section: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03",
      categorie: "a1b2c3d4-1111-4aaa-8aaa-111111111111",
      statut: "PUBLIE",
    });
  });

  it("ignore une catégorie sans section : le croisement n'existe pas", () => {
    expect(
      lireFiltresProjets("?categorie=a1b2c3d4-1111-4aaa-8aaa-111111111111")
    ).toEqual({ ...FILTRES_PROJETS_VIDES, categorie: null });
  });

  it("ignore un identifiant ou un statut forgé", () => {
    expect(lireFiltresProjets("?section=pas-un-identifiant&statut=INCONNU")).toEqual(
      FILTRES_PROJETS_VIDES
    );
  });

  it("tronque une recherche démesurée au lieu de la refuser", () => {
    const recherche = "a".repeat(200);
    expect(lireFiltresProjets(`?q=${recherche}`).recherche).toHaveLength(120);
  });

  it("n'écrit aucun défaut dans l'adresse", () => {
    expect(ecrireFiltresProjets(FILTRES_PROJETS_VIDES)).toBe("");
    expect(
      ecrireFiltresProjets({
        recherche: "   ",
        section: null,
        categorie: null,
        statut: null,
      })
    ).toBe("");
  });

  it("n'écrit jamais une catégorie sans section", () => {
    expect(
      ecrireFiltresProjets({
        recherche: "",
        section: null,
        categorie: "a1b2c3d4-1111-4aaa-8aaa-111111111111",
        statut: null,
      })
    ).toBe("");
  });

  it("fait l'aller-retour sans perdre la sélection", () => {
    const filtres = {
      recherche: "bois",
      section: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
      categorie: "b1b2c3d4-1111-4bbb-8bbb-111111111111",
      statut: "BROUILLON" as const,
    };

    expect(lireFiltresProjets(ecrireFiltresProjets(filtres))).toEqual(filtres);
  });

  it("reconnaît une sélection active, y compris une recherche espacée", () => {
    expect(filtresProjetsActifs(FILTRES_PROJETS_VIDES)).toBe(false);
    expect(filtresProjetsActifs({ ...FILTRES_PROJETS_VIDES, recherche: "  " })).toBe(false);
    expect(filtresProjetsActifs({ ...FILTRES_PROJETS_VIDES, recherche: "villa" })).toBe(true);
    expect(
      filtresProjetsActifs({
        ...FILTRES_PROJETS_VIDES,
        statut: "ARCHIVE",
      })
    ).toBe(true);
  });
});

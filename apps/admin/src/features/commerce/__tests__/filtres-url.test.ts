import { describe, expect, it } from "vitest";

import {
  ecrireFiltresCommandes,
  ecrireFiltresPaiements,
  filtresCommandesActifs,
  filtresPaiementsActifs,
  lireFiltresCommandes,
  lireFiltresPaiements,
} from "../filtres-url";

/**
 * Les filtres vivent dans l’adresse : ils se partagent et survivent à une
 * visite. Une valeur inconnue retombe sur « tous » plutôt que de casser
 * l’écran, et une recherche trop longue est tronquée.
 */
describe("filtres URL des commandes", () => {
  it("lit une adresse complète", () => {
    expect(lireFiltresCommandes("?q=diaw&statut=PAYE&type=PLAN")).toEqual({
      recherche: "diaw",
      statut: "PAYE",
      type: "PLAN",
    });
  });

  it("ignore les valeurs inconnues et tronque la recherche", () => {
    expect(
      lireFiltresCommandes("?statut=BROUILLON&type=INCONNU")
    ).toEqual({ recherche: "", statut: null, type: null });
    expect(lireFiltresCommandes(`?q=${"a".repeat(300)}`).recherche).toHaveLength(
      120
    );
  });

  it("n’écrit aucun défaut et reste stable en aller-retour", () => {
    expect(
      ecrireFiltresCommandes({ recherche: "  ", statut: null, type: null })
    ).toBe("");
    const ecrit = ecrireFiltresCommandes({
      recherche: "sarl",
      statut: "EN_ATTENTE",
      type: "MEUBLE",
    });
    expect(lireFiltresCommandes(ecrit)).toEqual({
      recherche: "sarl",
      statut: "EN_ATTENTE",
      type: "MEUBLE",
    });
  });

  it("dit si un filtre est réellement actif", () => {
    expect(
      filtresCommandesActifs({ recherche: "", statut: null, type: null })
    ).toBe(false);
    expect(
      filtresCommandesActifs({ recherche: "", statut: "PAYE", type: null })
    ).toBe(true);
    expect(
      filtresCommandesActifs({ recherche: "", statut: null, type: "PLAN" })
    ).toBe(true);
  });
});

describe("filtres URL des paiements", () => {
  it("lit une adresse complète", () => {
    expect(
      lireFiltresPaiements("?q=cinet&statut=SUCCES&moyen=MTN_MOMO")
    ).toEqual({
      recherche: "cinet",
      statut: "SUCCES",
      moyen: "MTN_MOMO",
    });
  });

  it("ignore les valeurs inconnues", () => {
    expect(
      lireFiltresPaiements("?statut=PAYE&moyen=ESPECES")
    ).toEqual({ recherche: "", statut: null, moyen: null });
  });

  it("reste stable en aller-retour", () => {
    const ecrit = ecrireFiltresPaiements({
      recherche: "CMD-2026-001",
      statut: "REMBOURSE",
      moyen: "ORANGE_MONEY",
    });
    expect(lireFiltresPaiements(ecrit)).toEqual({
      recherche: "CMD-2026-001",
      statut: "REMBOURSE",
      moyen: "ORANGE_MONEY",
    });
  });

  it("dit si un filtre est réellement actif", () => {
    expect(
      filtresPaiementsActifs({ recherche: "", statut: null, moyen: null })
    ).toBe(false);
    expect(
      filtresPaiementsActifs({
        recherche: "",
        statut: null,
        moyen: "CARTE_BANCAIRE",
      })
    ).toBe(true);
  });
});

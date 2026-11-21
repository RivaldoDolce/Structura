import { describe, expect, it } from "vitest";

import {
  ecrireFiltresDevis,
  filtresDevisActifs,
  lireFiltresDevis,
} from "../filtres-url";

/**
 * Les filtres vivent dans l'adresse : ils se partagent et survivent à une
 * visite. La lecture reste totale — une URL retouchée ne casse jamais l'écran.
 */
describe("filtres URL des devis", () => {
  it("lit une adresse complète", () => {
    expect(lireFiltresDevis("?q=diaw&statut=EN_COURS")).toEqual({
      recherche: "diaw",
      statut: "EN_COURS",
    });
  });

  it("ignore une valeur inconnue et tronque une recherche trop longue", () => {
    expect(lireFiltresDevis("?statut=BROUILLON")).toEqual({
      recherche: "",
      statut: null,
    });
    expect(lireFiltresDevis(`?q=${"a".repeat(300)}`).recherche).toHaveLength(120);
  });

  it("n'écrit aucun défaut dans l'adresse", () => {
    expect(ecrireFiltresDevis({ recherche: "  ", statut: null })).toBe("");
    expect(ecrireFiltresDevis({ recherche: "diaw", statut: null })).toBe("?q=diaw");
  });

  it("aller-retour stable", () => {
    const ecrit = ecrireFiltresDevis({ recherche: "sarl", statut: "ACCEPTE" });
    expect(lireFiltresDevis(ecrit)).toEqual({
      recherche: "sarl",
      statut: "ACCEPTE",
    });
  });

  it("dit si un filtre est réellement actif", () => {
    expect(filtresDevisActifs({ recherche: "", statut: null })).toBe(false);
    expect(filtresDevisActifs({ recherche: "", statut: "RECU" })).toBe(true);
    expect(filtresDevisActifs({ recherche: "x", statut: null })).toBe(true);
  });
});

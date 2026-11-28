import { describe, expect, it } from "vitest";

import { LONGUEUR_RECHERCHE_ACTIVITE_MAX } from "@/schemas/activite";

import {
  ecrireFiltresActivite,
  filtresActiviteActifs,
  lireFiltresActivite,
} from "../filtres-url";

describe("filtres d'activité dans l'adresse", () => {
  it("lit les valeurs connues et ignore les inconnues", () => {
    expect(
      lireFiltresActivite("?q=Nadine&action=ROLE_CHANGE&entite=Contenu&periode=7J")
    ).toEqual({
      recherche: "Nadine",
      action: "ROLE_CHANGE",
      entite: "Contenu",
      periode: "7J",
    });

    expect(lireFiltresActivite("?action=INCONNUE&entite=Autre&periode=1A")).toEqual({
      recherche: "",
      action: null,
      entite: null,
      periode: null,
    });
  });

  it("borne la recherche à la longueur admise", () => {
    const recherche = "a".repeat(LONGUEUR_RECHERCHE_ACTIVITE_MAX + 20);
    expect(lireFiltresActivite(`?q=${recherche}`).recherche).toHaveLength(
      LONGUEUR_RECHERCHE_ACTIVITE_MAX
    );
  });

  it("écrit une adresse stable, sans valeur vide", () => {
    expect(
      ecrireFiltresActivite({
        recherche: "  Nadine  ",
        action: "ROLE_CHANGE",
        entite: null,
        periode: "24H",
      })
    ).toBe("?q=Nadine&action=ROLE_CHANGE&periode=24H");
    expect(
      ecrireFiltresActivite({
        recherche: "",
        action: null,
        entite: null,
        periode: null,
      })
    ).toBe("");
  });

  it("reconnaît un filtre actif", () => {
    expect(
      filtresActiviteActifs({
        recherche: " ",
        action: null,
        entite: null,
        periode: null,
      })
    ).toBe(false);
    expect(
      filtresActiviteActifs({
        recherche: "",
        action: null,
        entite: null,
        periode: "30J",
      })
    ).toBe(true);
  });
});

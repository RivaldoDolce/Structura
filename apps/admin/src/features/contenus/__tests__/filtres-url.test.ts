import { describe, expect, it } from "vitest";

import { FILTRES_CONTENUS_VIDES } from "@/schemas/contenu";

import { ecrireFiltresContenus, filtresContenusActifs, lireFiltresContenus } from "../filtres-url";

const SECTION = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const CATEGORIE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";

/**
 * Une adresse est une entrée hostile : collée, recopiée, retouchée à la main.
 * La lecture est donc totale — elle rend des filtres vides plutôt que de faire
 * échouer l'écran — et l'écriture n'écrit que ce qui filtre réellement.
 */
describe("lireFiltresContenus", () => {
  it("rend les filtres vides pour une adresse vide", () => {
    expect(lireFiltresContenus("")).toEqual(FILTRES_CONTENUS_VIDES);
  });

  it("lit une sélection complète", () => {
    expect(
      lireFiltresContenus(
        `?q=ferraillage&section=${SECTION}&categorie=${CATEGORIE}&type=ARTICLE&statut=PUBLIE`
      )
    ).toEqual({
      recherche: "ferraillage",
      section: SECTION,
      categorie: CATEGORIE,
      type: "ARTICLE",
      statut: "PUBLIE",
    });
  });

  it("ignore les valeurs inconnues au lieu d'échouer", () => {
    expect(
      lireFiltresContenus("?section=pas-un-uuid&type=PAGE&statut=PROGRAMME&q=")
    ).toEqual(FILTRES_CONTENUS_VIDES);
  });

  it("ignore une catégorie sans section : la cascade ne se lit pas à l'envers", () => {
    expect(lireFiltresContenus(`?categorie=${CATEGORIE}`).categorie).toBeNull();
  });

  it("borne la recherche au lieu de la refuser", () => {
    const recherche = "a".repeat(400);
    expect(lireFiltresContenus(`?q=${recherche}`).recherche).toHaveLength(120);
  });
});

describe("ecrireFiltresContenus", () => {
  it("n'écrit rien pour les filtres vides", () => {
    expect(ecrireFiltresContenus(FILTRES_CONTENUS_VIDES)).toBe("");
  });

  it("n'écrit que les filtres actifs, et jamais une catégorie sans section", () => {
    const adresse = ecrireFiltresContenus({
      ...FILTRES_CONTENUS_VIDES,
      section: SECTION,
      categorie: CATEGORIE,
      type: "FAQ",
    });
    const parametres = new URLSearchParams(adresse);

    expect(adresse.startsWith("?")).toBe(true);
    expect(parametres.get("section")).toBe(SECTION);
    expect(parametres.get("categorie")).toBe(CATEGORIE);
    expect(parametres.get("type")).toBe("FAQ");
    expect(parametres.get("statut")).toBeNull();
    expect(parametres.get("q")).toBeNull();

    expect(
      new URLSearchParams(ecrireFiltresContenus({ ...FILTRES_CONTENUS_VIDES, categorie: CATEGORIE }))
        .get("categorie")
    ).toBeNull();
  });

  it("fait l'aller-retour sans perdre la sélection", () => {
    const filtres = {
      recherche: "table",
      section: SECTION,
      categorie: CATEGORIE,
      type: "GALERIE" as const,
      statut: "BROUILLON" as const,
    };
    expect(lireFiltresContenus(ecrireFiltresContenus(filtres))).toEqual(filtres);
  });
});

describe("filtresContenusActifs", () => {
  it("distingue l'absence de filtre d'une sélection", () => {
    expect(filtresContenusActifs(FILTRES_CONTENUS_VIDES)).toBe(false);
    expect(filtresContenusActifs({ ...FILTRES_CONTENUS_VIDES, recherche: "  " })).toBe(false);
    expect(filtresContenusActifs({ ...FILTRES_CONTENUS_VIDES, statut: "ARCHIVE" })).toBe(true);
  });
});

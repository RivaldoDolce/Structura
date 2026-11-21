import { describe, expect, it } from "vitest";

import {
  FILTRES_CONTENUS_VIDES,
  schemaContenu,
  schemaFiltresContenus,
  schemaSaisieContenu,
  schemaSaisieCreationContenu,
} from "../contenu";

import type { Contenu } from "../contenu";

const SECTION = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const CATEGORIE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";

function contenu(partiel: Partial<Contenu> = {}): Contenu {
  return {
    id: "0c1e2d3a-0001-4b5c-8d9e-000000000001",
    sectionId: SECTION,
    categorieId: null,
    type: "ARTICLE",
    slug: "plan-de-ferraillage",
    titre: "Pourquoi un plan de ferraillage",
    extrait: "Le ferraillage se lit sur un plan.",
    contenu: "Un plan de ferraillage décrit chaque barre.",
    couvertureMediaId: null,
    statut: "BROUILLON",
    publieLe: null,
    seoTitre: null,
    seoDescription: null,
    creeLe: "2026-09-01T08:00:00.000Z",
    misAJourLe: "2026-09-10T08:00:00.000Z",
    supprimeLe: null,
    ...partiel,
  };
}

describe("schemaContenu", () => {
  it("accepte un contenu complet en brouillon", () => {
    expect(schemaContenu.safeParse(contenu()).success).toBe(true);
  });

  it("accepte un contenu publié, daté, rattaché à une catégorie", () => {
    const publie = contenu({
      categorieId: CATEGORIE,
      statut: "PUBLIE",
      publieLe: "2026-09-12T08:00:00.000Z",
      couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01",
    });
    expect(schemaContenu.safeParse(publie).success).toBe(true);
  });

  it("refuse un type inconnu de la typologie fermée", () => {
    expect(schemaContenu.safeParse(contenu({ type: "PAGE_LIBRE" as never })).success).toBe(false);
  });

  it("refuse un statut inconnu", () => {
    expect(schemaContenu.safeParse(contenu({ statut: "PROGRAMME" as never })).success).toBe(false);
  });

  it("refuse un statut publié sans date de publication", () => {
    const resultat = schemaContenu.safeParse(contenu({ statut: "PUBLIE" }));
    expect(resultat.success).toBe(false);
  });

  it("refuse une date de publication sur un brouillon", () => {
    const resultat = schemaContenu.safeParse(
      contenu({ statut: "BROUILLON", publieLe: "2026-09-12T08:00:00.000Z" })
    );
    expect(resultat.success).toBe(false);
  });

  it("refuse un statut archivé sans date d'archivage, et l'inverse", () => {
    expect(schemaContenu.safeParse(contenu({ statut: "ARCHIVE" })).success).toBe(false);
    expect(
      schemaContenu.safeParse(
        contenu({ statut: "BROUILLON", supprimeLe: "2026-10-01T08:00:00.000Z" })
      ).success
    ).toBe(false);
  });

  it("refuse un identifiant mal formé et un texte vide mais présent", () => {
    expect(schemaContenu.safeParse(contenu({ id: "pas-un-uuid" })).success).toBe(false);
    expect(schemaContenu.safeParse(contenu({ extrait: "  " })).success).toBe(false);
    expect(schemaContenu.safeParse(contenu({ titre: "" })).success).toBe(false);
  });
});

describe("schemaSaisieCreationContenu", () => {
  const valide = {
    type: "ARTICLE",
    sectionId: SECTION,
    categorieId: null,
    titre: "  Pourquoi un plan de ferraillage  ",
    slug: "plan-de-ferraillage",
    extrait: null,
    contenu: null,
    couvertureMediaId: null,
    seoTitre: null,
    seoDescription: null,
  };

  it("accepte une saisie valide et normalise les espaces du titre", () => {
    const lue = schemaSaisieCreationContenu.parse(valide);
    expect(lue.titre).toBe("Pourquoi un plan de ferraillage");
    expect(lue.type).toBe("ARTICLE");
  });

  it("exige un type connu", () => {
    expect(schemaSaisieCreationContenu.safeParse({ ...valide, type: undefined }).success).toBe(false);
    expect(schemaSaisieCreationContenu.safeParse({ ...valide, type: "PAGE" }).success).toBe(false);
  });

  it("exige une section identifiée", () => {
    expect(schemaSaisieCreationContenu.safeParse({ ...valide, sectionId: "x" }).success).toBe(false);
  });

  it("refuse un slug qui ne tient pas dans une URL", () => {
    expect(
      schemaSaisieCreationContenu.safeParse({ ...valide, slug: "Plan De Ferraillage" }).success
    ).toBe(false);
  });
});

describe("schemaSaisieContenu (édition)", () => {
  it("ne porte pas le type : il est figé à la création", () => {
    const lue = schemaSaisieContenu.parse({
      sectionId: SECTION,
      categorieId: null,
      titre: "Titre",
      slug: "titre",
      extrait: null,
      contenu: null,
      couvertureMediaId: null,
      seoTitre: null,
      seoDescription: null,
      type: "ARTICLE",
    });
    expect("type" in lue).toBe(false);
  });
});

describe("schemaFiltresContenus", () => {
  it("accepte les filtres vides", () => {
    expect(schemaFiltresContenus.safeParse(FILTRES_CONTENUS_VIDES).success).toBe(true);
  });

  it("refuse un type ou un statut inconnu", () => {
    expect(
      schemaFiltresContenus.safeParse({ ...FILTRES_CONTENUS_VIDES, type: "PAGE" }).success
    ).toBe(false);
    expect(
      schemaFiltresContenus.safeParse({ ...FILTRES_CONTENUS_VIDES, statut: "PROGRAMME" }).success
    ).toBe(false);
  });
});

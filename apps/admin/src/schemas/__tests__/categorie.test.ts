import { describe, expect, it } from "vitest";

import {
  schemaCategorie,
  schemaSaisieCategorie,
  schemaSaisieCreationCategorie,
} from "../categorie";

/**
 * Categorie : l'unite de l'arbre du cahier §16.
 *
 * Une categorie appartient a une section, a un parent optionnel, a une
 * profondeur bornee (0, 1, 2). Le type lui-meme porte ces bornes : un
 * ecran ne peut pas fabriquer une profondeur 3 sans casser le typage.
 */
const CATEGORIE_VALIDE = {
  id: "c1d2e3f4-1234-4abc-8def-1234567890ab",
  sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
  parentId: null,
  profondeur: 0,
  nom: "Gros oeuvre",
  slug: "gros-oeuvre",
  description: null,
  ordre: 0,
  actif: true,
  publie: true,
  nbContenus: 2,
  creeLe: "2026-09-01T08:00:00.000Z",
  misAJourLe: "2026-09-28T07:15:00.000Z",
  publieLe: "2026-09-10T08:00:00.000Z",
  supprimeLe: null,
};

describe("schemaCategorie", () => {
  it("accepte une categorie racine complete", () => {
    const lue = schemaCategorie.parse(CATEGORIE_VALIDE);
    expect(lue.profondeur).toBe(0);
    expect(lue.parentId).toBeNull();
  });

  it("accepte une sous-categorie avec parent et profondeur 1", () => {
    const lue = schemaCategorie.parse({
      ...CATEGORIE_VALIDE,
      id: "d1d2e3f4-1234-4abc-8def-1234567890ab",
      parentId: CATEGORIE_VALIDE.id,
      profondeur: 1,
      nom: "Fondations",
      slug: "fondations",
      ordre: 1,
    });
    expect(lue.parentId).toBe(CATEGORIE_VALIDE.id);
  });

  it("refuse une profondeur hors borne 0-2", () => {
    expect(() =>
      schemaCategorie.parse({ ...CATEGORIE_VALIDE, profondeur: 3 })
    ).toThrow();
  });

  it("refuse un parent qui est la categorie elle-meme", () => {
    expect(() =>
      schemaCategorie.parse({ ...CATEGORIE_VALIDE, parentId: CATEGORIE_VALIDE.id })
    ).toThrow(/elle-meme|elle-même|parent/i);
  });
});

describe("schemaSaisieCreationCategorie", () => {
  it("accepte une saisie racine, section et nom", () => {
    const saisie = schemaSaisieCreationCategorie.parse({
      sectionId: CATEGORIE_VALIDE.sectionId,
      parentId: null,
      nom: "Second oeuvre",
      slug: "second-oeuvre",
      description: null,
      ordre: 1,
    });
    expect(saisie.nom).toBe("Second oeuvre");
  });

  it("refuse un nom trop court et un slug invalide", () => {
    expect(
      schemaSaisieCreationCategorie.safeParse({
        sectionId: CATEGORIE_VALIDE.sectionId,
        parentId: null,
        nom: "A",
        slug: "MAUVAIS_SLUG",
        description: null,
        ordre: 0,
      }).success
    ).toBe(false);
  });

  it("la saisie de modification ne contient ni section ni parent", () => {
    const cles = Object.keys(schemaSaisieCategorie.shape);
    expect(cles).not.toContain("sectionId");
    expect(cles).not.toContain("parentId");
  });
});

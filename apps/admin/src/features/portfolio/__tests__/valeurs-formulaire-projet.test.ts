import { describe, expect, it } from "vitest";

import { PROJETS_PORTFOLIO_DEMO } from "@/fixtures/projets-portfolio";

import {
  VALEURS_PROJET_VIDES,
  erreursFormulaireProjet,
  slugPropose,
  valeursDepuisProjet,
  valeursProjetVierges,
  versSaisieProjet,
} from "../valeurs-formulaire-projet";

/**
 * La couche de valeurs est la seule à convertir entre les champs HTML et la
 * saisie typée. Ces tests la fixent sur les deux erreurs classiques : une
 * chaîne vide qui devient un `null` légitime, et une année à moitié tapée qui
 * ne doit jamais devenir un nombre valide par accident.
 */
describe("valeurs du formulaire de projet", () => {
  it("projette un DTO vers des chaînes, sans perdre les listes", () => {
    const projet = PROJETS_PORTFOLIO_DEMO[1]!;
    const valeurs = valeursDepuisProjet(projet);

    expect(valeurs.titre).toBe(projet.titre);
    expect(valeurs.slug).toBe(projet.slug);
    expect(valeurs.description).toBe(projet.description ?? "");
    expect(valeurs.annee).toBe("2024");
    expect(valeurs.surface).toBe("210 m²");
    expect(valeurs.galerie).toEqual(projet.galerie);
    expect(valeurs.contenusAssocies).toEqual(projet.contenusAssocies);

    // Les tableaux sont neufs : modifier le formulaire ne touche pas la fixture.
    expect(valeurs.galerie).not.toBe(projet.galerie);
    expect(valeurs.contenusAssocies).not.toBe(projet.contenusAssocies);
  });

  it("projette les absences en chaînes vides, jamais en « null » affiché", () => {
    const projet = PROJETS_PORTFOLIO_DEMO.find(
      (candidat) => candidat.description === null && candidat.surface === null
    )!;
    const valeurs = valeursDepuisProjet(projet);

    expect(valeurs.description).toBe("");
    expect(valeurs.surface).toBe("");
  });

  it("convertit les champs facultatifs vides en null", () => {
    const saisie = versSaisieProjet(VALEURS_PROJET_VIDES);

    expect(saisie.description).toBeNull();
    expect(saisie.annee).toBeNull();
    expect(saisie.surface).toBeNull();
    expect(saisie.categorieId).toBeNull();
    expect(saisie.couvertureMediaId).toBeNull();
  });

  it("convertit une année numérique et refuse une année à moitié tapée", () => {
    expect(versSaisieProjet({ ...VALEURS_PROJET_VIDES, annee: "2025" }).annee).toBe(2025);
    expect(Number.isNaN(versSaisieProjet({ ...VALEURS_PROJET_VIDES, annee: "20a" }).annee)).toBe(
      true
    );
    expect(versSaisieProjet({ ...VALEURS_PROJET_VIDES, annee: "  " }).annee).toBeNull();
  });

  it("signale les champs requis absents", () => {
    const erreurs = erreursFormulaireProjet(VALEURS_PROJET_VIDES);

    expect(erreurs.titre).toBeDefined();
    expect(erreurs.slug).toBeDefined();
    expect(erreurs.resume).toBeDefined();
    expect(erreurs.localisation).toBeDefined();
    expect(erreurs.sectionId).toBeDefined();
    expect(erreurs.annee).toBeUndefined();
    expect(erreurs.surface).toBeUndefined();
  });

  it("borne l'année au domaine public", () => {
    const base = {
      ...VALEURS_PROJET_VIDES,
      titre: "Villa Bastos",
      slug: "villa-bastos",
      resume: "Un résumé.",
      localisation: "Yaoundé",
      sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03",
    };

    expect(erreursFormulaireProjet({ ...base, annee: "1899" }).annee).toBeDefined();
    expect(erreursFormulaireProjet({ ...base, annee: "2101" }).annee).toBeDefined();
    expect(erreursFormulaireProjet({ ...base, annee: "2025" }).annee).toBeUndefined();
  });

  it("refuse une galerie en double, incluant la couverture, ou trop longue", () => {
    const base = {
      ...VALEURS_PROJET_VIDES,
      titre: "Villa Bastos",
      slug: "villa-bastos",
      resume: "Un résumé.",
      localisation: "Yaoundé",
      sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03",
      couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07",
    };

    expect(
      erreursFormulaireProjet({
        ...base,
        galerie: [
          "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01",
          "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01",
        ],
      }).galerie
    ).toBeDefined();

    expect(
      erreursFormulaireProjet({
        ...base,
        galerie: ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07"],
      }).galerie
    ).toBeDefined();

    const trop = Array.from(
      { length: 13 },
      (_, rang) => `c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c${String(rang + 1).padStart(2, "0")}`
    );
    expect(erreursFormulaireProjet({ ...base, galerie: trop }).galerie).toBeDefined();
  });

  it("refuse plus de huit contenus associés", () => {
    const base = {
      ...VALEURS_PROJET_VIDES,
      titre: "Villa Bastos",
      slug: "villa-bastos",
      resume: "Un résumé.",
      localisation: "Yaoundé",
      sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03",
    };
    const trop = Array.from(
      { length: 9 },
      (_, rang) => `0c1e2d3a-000${rang + 1}-4b5c-8d9e-00000000000${rang + 1}`
    );

    expect(erreursFormulaireProjet({ ...base, contenusAssocies: trop }).contenusAssocies).toBeDefined();
  });

  it("propose une adresse dérivée du titre", () => {
    expect(slugPropose("Villa Bastos")).toBe("villa-bastos");
    expect(slugPropose("Mobilier de bureau en padouk")).toBe("mobilier-de-bureau-en-padouk");
  });

  it("rend des tableaux neufs à chaque création", () => {
    const premier = valeursProjetVierges();
    const second = valeursProjetVierges();

    premier.galerie.push("x");
    expect(second.galerie).toEqual([]);
  });
});

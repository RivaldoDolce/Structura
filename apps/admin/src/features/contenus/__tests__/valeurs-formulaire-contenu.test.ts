import { describe, expect, it } from "vitest";

import {
  apercuDepuisValeurs,
  erreursFormulaireContenu,
  valeursDepuisContenu,
  valeursVierges,
  versSaisieCreation,
  versSaisieModification,
} from "../valeurs-formulaire-contenu";

import type { ValeursFormulaireContenu } from "../valeurs-formulaire-contenu";
import type { Contenu } from "@/schemas/contenu";

const SECTION = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const CATEGORIE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";

function valeurs(partiel: Partial<ValeursFormulaireContenu> = {}): ValeursFormulaireContenu {
  return {
    ...valeursVierges(),
    type: "ARTICLE",
    titre: "Pourquoi un plan de ferraillage",
    slug: "plan-de-ferraillage",
    sectionId: SECTION,
    ...partiel,
  };
}

function contenu(partiel: Partial<Contenu> = {}): Contenu {
  return {
    id: "0c1e2d3a-0001-4b5c-8d9e-000000000001",
    sectionId: SECTION,
    categorieId: CATEGORIE,
    type: "ARTICLE",
    slug: "plan-de-ferraillage",
    titre: "Pourquoi un plan de ferraillage",
    extrait: "Le ferraillage se lit sur un plan.",
    contenu: "Un plan décrit chaque barre.",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01",
    statut: "BROUILLON",
    publieLe: null,
    seoTitre: "Le plan de ferraillage",
    seoDescription: "Pourquoi le ferraillage se prépare sur plan.",
    creeLe: "2026-09-01T08:00:00.000Z",
    misAJourLe: "2026-09-10T08:00:00.000Z",
    supprimeLe: null,
    ...partiel,
  };
}

describe("valeursDepuisContenu", () => {
  it("préremplit tous les champs, les absents en chaîne vide", () => {
    const remplies = valeursDepuisContenu(contenu());
    expect(remplies).toMatchObject({
      type: "ARTICLE",
      sectionId: SECTION,
      categorieId: CATEGORIE,
      couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01",
      seoTitre: "Le plan de ferraillage",
    });

    const minimales = valeursDepuisContenu(
      contenu({
        categorieId: null,
        extrait: null,
        contenu: null,
        couvertureMediaId: null,
        seoTitre: null,
        seoDescription: null,
      })
    );
    expect(minimales.categorieId).toBe("");
    expect(minimales.extrait).toBe("");
    expect(minimales.contenu).toBe("");
    expect(minimales.couvertureMediaId).toBe("");
    expect(minimales.seoTitre).toBe("");
    expect(minimales.seoDescription).toBe("");
  });
});

describe("versSaisieModification", () => {
  it("normalise les espaces et convertit les vides en absence", () => {
    const saisie = versSaisieModification(
      valeurs({
        titre: "  Titre  ",
        slug: " plan-de-ferraillage ",
        extrait: "   ",
        contenu: "\n",
        seoTitre: "",
        seoDescription: "  ",
      })
    );

    expect(saisie.titre).toBe("Titre");
    expect(saisie.slug).toBe("plan-de-ferraillage");
    expect(saisie.extrait).toBeNull();
    expect(saisie.contenu).toBeNull();
    expect(saisie.seoTitre).toBeNull();
    expect(saisie.seoDescription).toBeNull();
    expect(saisie.categorieId).toBeNull();
    expect(saisie.couvertureMediaId).toBeNull();
  });

  it("ne porte jamais le type : il est figé", () => {
    expect("type" in versSaisieModification(valeurs())).toBe(false);
  });
});

describe("versSaisieCreation", () => {
  it("ajoute le type choisi à la saisie commune", () => {
    const saisie = versSaisieCreation({ ...valeurs(), type: "FAQ" });
    expect(saisie.type).toBe("FAQ");
    expect(saisie.slug).toBe("plan-de-ferraillage");
  });
});

describe("erreursFormulaireContenu", () => {
  it("accepte une saisie complète", () => {
    expect(erreursFormulaireContenu(valeurs())).toEqual({});
  });

  it("exige le type avant tout envoi : il ne se change plus ensuite", () => {
    expect(erreursFormulaireContenu(valeurs({ type: "" })).type).toContain("type");
  });

  it("remonte les erreurs de champ du domaine", () => {
    const erreurs = erreursFormulaireContenu(
      valeurs({ titre: "", slug: "Pas Une Adresse", sectionId: "" })
    );
    expect(erreurs.titre).toBeDefined();
    expect(erreurs.slug).toBeDefined();
    expect(erreurs.sectionId).toBeDefined();
  });
});

describe("apercuDepuisValeurs", () => {
  it("rend des libellés de repli quand rien n'est saisi", () => {
    const apercu = apercuDepuisValeurs(valeursVierges(), undefined, undefined);
    expect(apercu.typeLibelle).toBe("Type à choisir");
    expect(apercu.titre).toBe("Titre du contenu");
    expect(apercu.sectionNom).toBe("Section à choisir");
    expect(apercu.categorieNom).toBeNull();
    expect(apercu.seoTitre).toBeNull();
  });

  it("rend les noms réels et les textes saisis", () => {
    const apercu = apercuDepuisValeurs(
      valeurs({ titre: "  Titre  ", seoTitre: "  Titre SEO  ", extrait: " Extrait " }),
      { nom: "Ingénierie & construction" },
      { nom: "Gros oeuvre" }
    );
    expect(apercu.titre).toBe("Titre");
    expect(apercu.typeLibelle).toBe("Article");
    expect(apercu.sectionNom).toBe("Ingénierie & construction");
    expect(apercu.categorieNom).toBe("Gros oeuvre");
    expect(apercu.seoTitre).toBe("Titre SEO");
    expect(apercu.extrait).toBe("Extrait");
  });
});

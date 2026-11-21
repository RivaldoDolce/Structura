import { describe, expect, it } from "vitest";

import {
  CHAMPS_SAISIE_CONTENU,
  DESCRIPTIONS_TYPE_CONTENU,
  LIBELLES_TYPE_CONTENU,
  LONGUEUR_CONTENU_MAX,
  LONGUEUR_EXTRAIT_MAX,
  LONGUEUR_SEO_DESCRIPTION_MAX,
  LONGUEUR_SEO_TITRE_MAX,
  LONGUEUR_SLUG_CONTENU_MAX,
  LONGUEUR_TITRE_CONTENU_MAX,
  TYPES_CONTENU,
  erreursSaisieContenu,
  filtrerContenus,
  peutPublierContenu,
  raisonRefusCouverture,
  raisonRefusPublicationContenu,
  raisonRefusSaisieContenu,
  slugDepuisTitre,
  trierContenus,
} from "../contenu";

import type { Contenu, FiltresContenus, SaisieContenu } from "@/schemas/contenu";

const SECTION_INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const SECTION_EBENISTERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02";
const CATEGORIE_GROS_OEUVRE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";
const CATEGORIE_TABLES = "b1b2c3d4-1111-4bbb-8bbb-111111111111";

function contenu(partiel: Partial<Contenu> = {}): Contenu {
  return {
    id: "0c1e2d3a-0001-4b5c-8d9e-000000000001",
    sectionId: SECTION_INGENIERIE,
    categorieId: null,
    type: "ARTICLE",
    slug: "plan-de-ferraillage",
    titre: "Pourquoi un plan de ferraillage avant le coulage",
    extrait: "Le ferraillage se lit sur un plan, pas sur le chantier.",
    contenu: null,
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

function saisie(partiel: Partial<SaisieContenu> = {}): SaisieContenu {
  return {
    sectionId: SECTION_INGENIERIE,
    categorieId: null,
    titre: "Pourquoi un plan de ferraillage avant le coulage",
    slug: "plan-de-ferraillage",
    extrait: null,
    contenu: null,
    couvertureMediaId: null,
    seoTitre: null,
    seoDescription: null,
    ...partiel,
  };
}

function filtres(partiel: Partial<FiltresContenus> = {}): FiltresContenus {
  return {
    recherche: "",
    section: null,
    categorie: null,
    type: null,
    statut: null,
    ...partiel,
  };
}

describe("typologie des contenus", () => {
  it("expose exactement les sept types du cahier, chacun nommé et décrit", () => {
    expect(TYPES_CONTENU).toHaveLength(7);
    expect(new Set(TYPES_CONTENU).size).toBe(7);
    for (const type of TYPES_CONTENU) {
      expect(LIBELLES_TYPE_CONTENU[type].trim().length).toBeGreaterThan(0);
      expect(DESCRIPTIONS_TYPE_CONTENU[type].trim().length).toBeGreaterThan(0);
    }
  });
});

describe("slugDepuisTitre", () => {
  it("dérive une adresse lisible du titre", () => {
    expect(slugDepuisTitre("Étude de structure & notes de calcul")).toBe(
      "etude-de-structure-notes-de-calcul"
    );
  });

  it("borne la longueur sans laisser de séparateur final", () => {
    const slug = slugDepuisTitre("mot ".repeat(80));
    expect(slug.length).toBeLessThanOrEqual(LONGUEUR_SLUG_CONTENU_MAX);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("erreursSaisieContenu", () => {
  it("accepte une saisie complète et valide", () => {
    expect(erreursSaisieContenu(saisie())).toEqual({});
  });

  it("exige un titre non vide et borné", () => {
    expect(erreursSaisieContenu(saisie({ titre: "   " })).titre).toContain("titre");
    expect(erreursSaisieContenu(saisie({ titre: "a".repeat(LONGUEUR_TITRE_CONTENU_MAX + 1) })).titre)
      .toContain(String(LONGUEUR_TITRE_CONTENU_MAX));
  });

  it("refuse une adresse qui ne tient pas dans une URL", () => {
    expect(erreursSaisieContenu(saisie({ slug: "Adresse Invalide" })).slug).toBeDefined();
  });

  it("exige une section", () => {
    expect(erreursSaisieContenu(saisie({ sectionId: "" })).sectionId).toBeDefined();
  });

  it("refuse un extrait vide mais présent, et un extrait trop long", () => {
    expect(erreursSaisieContenu(saisie({ extrait: "  " })).extrait).toContain("vide");
    expect(
      erreursSaisieContenu(saisie({ extrait: "a".repeat(LONGUEUR_EXTRAIT_MAX + 1) })).extrait
    ).toContain(String(LONGUEUR_EXTRAIT_MAX));
  });

  it("refuse un corps vide mais présent, et un corps trop long", () => {
    expect(erreursSaisieContenu(saisie({ contenu: "\n" })).contenu).toContain("vide");
    expect(
      erreursSaisieContenu(saisie({ contenu: "a".repeat(LONGUEUR_CONTENU_MAX + 1) })).contenu
    ).toContain(String(LONGUEUR_CONTENU_MAX));
  });

  it("borne le titre et la description de référencement", () => {
    expect(
      erreursSaisieContenu(saisie({ seoTitre: "a".repeat(LONGUEUR_SEO_TITRE_MAX + 1) })).seoTitre
    ).toContain(String(LONGUEUR_SEO_TITRE_MAX));
    expect(
      erreursSaisieContenu(
        saisie({ seoDescription: "a".repeat(LONGUEUR_SEO_DESCRIPTION_MAX + 1) })
      ).seoDescription
    ).toContain(String(LONGUEUR_SEO_DESCRIPTION_MAX));
    expect(erreursSaisieContenu(saisie({ seoTitre: " " })).seoTitre).toContain("vide");
  });
});

describe("raisonRefusSaisieContenu", () => {
  it("rend la première faute dans l'ordre du formulaire", () => {
    const refus = raisonRefusSaisieContenu(
      saisie({ titre: "", slug: "Adresse Invalide", sectionId: "" })
    );
    expect(refus).toContain("titre");
  });

  it("ne refuse rien quand la saisie est valide", () => {
    expect(raisonRefusSaisieContenu(saisie())).toBeNull();
  });

  it("déclare ses champs dans l'ordre où le formulaire les présente", () => {
    expect(CHAMPS_SAISIE_CONTENU).toEqual([
      "titre",
      "slug",
      "sectionId",
      "extrait",
      "contenu",
      "seoTitre",
      "seoDescription",
    ]);
  });
});

describe("raisonRefusPublicationContenu", () => {
  it("refuse un contenu archivé", () => {
    const archive = contenu({
      statut: "ARCHIVE",
      publieLe: null,
      supprimeLe: "2026-10-01T08:00:00.000Z",
    });
    expect(raisonRefusPublicationContenu(archive)).toContain("archivé");
    expect(peutPublierContenu(archive)).toBe(false);
  });

  it("refuse un contenu sans titre ou sans adresse valide", () => {
    expect(raisonRefusPublicationContenu(contenu({ titre: " " }))).toContain("titre");
    expect(raisonRefusPublicationContenu(contenu({ slug: "Pas Une Adresse" }))).toContain(
      "slug"
    );
  });

  it("refuse un contenu sans section", () => {
    expect(raisonRefusPublicationContenu(contenu({ sectionId: "inconnue" }))).toContain(
      "section"
    );
  });

  it("accepte un contenu prêt à publier", () => {
    expect(raisonRefusPublicationContenu(contenu())).toBeNull();
    expect(peutPublierContenu(contenu())).toBe(true);
  });
});

describe("raisonRefusCouverture", () => {
  it("accepte une image prête", () => {
    expect(raisonRefusCouverture({ mimeType: "image/webp", statut: "READY" })).toBeNull();
  });

  it("refuse un document : une couverture est une image", () => {
    expect(raisonRefusCouverture({ mimeType: "application/pdf", statut: "READY" })).toContain(
      "image"
    );
  });

  it("refuse un média qui n'est pas encore prêt", () => {
    expect(raisonRefusCouverture({ mimeType: "image/webp", statut: "PENDING" })).toContain(
      "prêt"
    );
  });

  it("refuse un média archivé, avant même son format", () => {
    expect(raisonRefusCouverture({ mimeType: "application/pdf", statut: "ARCHIVED" })).toContain(
      "archivé"
    );
  });
});

describe("filtrerContenus", () => {
  const contenus = [
    contenu({
      id: "0c1e2d3a-0001-4b5c-8d9e-000000000001",
      titre: "Étude de structure",
      slug: "etude-de-structure",
      extrait: "Notes de calcul",
      categorieId: CATEGORIE_GROS_OEUVRE,
      type: "SERVICE",
      statut: "PUBLIE",
      publieLe: "2026-09-12T08:00:00.000Z",
    }),
    contenu({
      id: "0c1e2d3a-0002-4b5c-8d9e-000000000002",
      titre: "Table de réunion en padouk",
      slug: "table-reunion-padouk",
      extrait: null,
      sectionId: SECTION_EBENISTERIE,
      categorieId: CATEGORIE_TABLES,
      type: "GALERIE",
      statut: "BROUILLON",
    }),
    contenu({
      id: "0c1e2d3a-0003-4b5c-8d9e-000000000003",
      titre: "Questions fréquentes sur les fondations",
      slug: "faq-fondations",
      extrait: "Semelles, longrines, béton",
      type: "FAQ",
      statut: "ARCHIVE",
      supprimeLe: "2026-10-02T08:00:00.000Z",
    }),
  ];

  it("rend tout dans l'ordre reçu quand aucun filtre n'est posé", () => {
    expect(filtrerContenus(contenus, filtres()).map((item) => item.id)).toEqual(
      contenus.map((item) => item.id)
    );
  });

  it("cherche sans tenir compte de la casse ni des accents, dans le titre, l'extrait et le slug", () => {
    expect(filtrerContenus(contenus, filtres({ recherche: "etude" }))).toHaveLength(1);
    expect(filtrerContenus(contenus, filtres({ recherche: "BÉTON" }))).toHaveLength(1);
    expect(filtrerContenus(contenus, filtres({ recherche: "faq-" }))).toHaveLength(1);
    expect(filtrerContenus(contenus, filtres({ recherche: "introuvable" }))).toHaveLength(0);
  });

  it("combine section, catégorie, type et statut", () => {
    expect(filtrerContenus(contenus, filtres({ section: SECTION_EBENISTERIE }))).toHaveLength(1);
    expect(filtrerContenus(contenus, filtres({ categorie: CATEGORIE_GROS_OEUVRE }))).toHaveLength(
      1
    );
    expect(filtrerContenus(contenus, filtres({ type: "FAQ" }))).toHaveLength(1);
    expect(filtrerContenus(contenus, filtres({ statut: "ARCHIVE" }))).toHaveLength(1);
    expect(
      filtrerContenus(
        contenus,
        filtres({ section: SECTION_INGENIERIE, categorie: CATEGORIE_GROS_OEUVRE, type: "SERVICE" })
      )
    ).toHaveLength(1);
  });
});

describe("trierContenus", () => {
  it("range la dernière modification d'abord, le titre en départage", () => {
    const ancien = contenu({
      id: "0c1e2d3a-0001-4b5c-8d9e-000000000001",
      titre: "B",
      misAJourLe: "2026-09-01T08:00:00.000Z",
    });
    const recent = contenu({
      id: "0c1e2d3a-0002-4b5c-8d9e-000000000002",
      titre: "A",
      misAJourLe: "2026-10-01T08:00:00.000Z",
    });
    const memeDateA = contenu({
      id: "0c1e2d3a-0003-4b5c-8d9e-000000000003",
      titre: "Atelier",
      misAJourLe: "2026-10-01T08:00:00.000Z",
    });
    const memeDateE = contenu({
      id: "0c1e2d3a-0004-4b5c-8d9e-000000000004",
      titre: "Étude",
      misAJourLe: "2026-10-01T08:00:00.000Z",
    });

    const tries = trierContenus([ancien, recent, memeDateE, memeDateA]);
    expect(tries.map((item) => item.id)).toEqual([
      "0c1e2d3a-0002-4b5c-8d9e-000000000002",
      "0c1e2d3a-0003-4b5c-8d9e-000000000003",
      "0c1e2d3a-0004-4b5c-8d9e-000000000004",
      "0c1e2d3a-0001-4b5c-8d9e-000000000001",
    ]);
  });

  it("ne modifie pas la liste reçue", () => {
    const source = [contenu({ titre: "B" }), contenu({ titre: "A" })];
    const copie = [...source];
    trierContenus(source);
    expect(source).toEqual(copie);
  });
});

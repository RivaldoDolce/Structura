import { describe, expect, it } from "vitest";

import {
  ANNEE_MAX,
  ANNEE_MIN,
  CONTENUS_ASSOCIES_MAX,
  GALERIE_MAX,
  LONGUEUR_LOCALISATION_MAX,
  LONGUEUR_RESUME_PROJET_MAX,
  LONGUEUR_SURFACE_MAX,
  LONGUEUR_TITRE_PROJET_MAX,
  erreursSaisieProjet,
  filtrerProjets,
  raisonRefusPublicationProjet,
  raisonRefusSaisieProjet,
  slugDepuisTitreProjet,
  trierProjets,
} from "../portfolio";

import type { FiltresProjets, ProjetPortfolio, SaisieProjetPortfolio } from "@/schemas/portfolio";

/**
 * Le portfolio est une vitrine : une carte sans couverture, un lieu absent ou
 * une galerie qui répète la même image sont des défauts visibles avant d'être
 * des défauts de données. Ces règles vivent ici, hors de l'écran et du magasin,
 * pour que le formulaire, la liste et le futur service répondent pareil.
 */

const SECTION = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const AUTRE_SECTION = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02";
const CATEGORIE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";
const IMAGE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01";
const IMAGE_2 = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02";
const CONTENU = "0c1e2d3a-0001-4b5c-8d9e-000000000001";

function saisie(partiel: Partial<SaisieProjetPortfolio> = {}): SaisieProjetPortfolio {
  return {
    titre: "Villa Bastos",
    slug: "villa-bastos",
    resume: "Villa contemporaine R+1, structure béton armé et menuiseries sur mesure.",
    description: "Une villa livrée clé en main, de l'étude de structure à la réception.",
    localisation: "Bastos, Yaoundé",
    annee: 2025,
    surface: "340 m²",
    sectionId: SECTION,
    categorieId: null,
    couvertureMediaId: IMAGE,
    galerie: [IMAGE_2],
    contenusAssocies: [CONTENU],
    ...partiel,
  };
}

function projet(partiel: Partial<ProjetPortfolio> = {}): ProjetPortfolio {
  return {
    id: "0f1e2d3a-0001-4c5d-8e9f-000000000001",
    ...saisie(),
    statut: "PUBLIE",
    publieLe: "2026-10-01T09:00:00.000Z",
    creeLe: "2026-09-01T09:00:00.000Z",
    misAJourLe: "2026-10-01T09:00:00.000Z",
    supprimeLe: null,
    ...partiel,
  };
}

function filtres(partiel: Partial<FiltresProjets> = {}): FiltresProjets {
  return {
    recherche: "",
    section: null,
    categorie: null,
    statut: null,
    ...partiel,
  };
}

describe("dérivation du slug", () => {
  it("suit le titre, sans accent ni ponctuation décorative", () => {
    expect(slugDepuisTitreProjet("Villa Bastos — R+1")).toBe("villa-bastos-r-1");
    expect(slugDepuisTitreProjet("Ébénisterie d'art")).toBe("ebenisterie-d-art");
  });

  it("borne l'adresse à la longueur d'un slug de projet", () => {
    const slug = slugDepuisTitreProjet("a".repeat(200));
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });
});

describe("validation d'une saisie", () => {
  it("accepte une saisie complète et cohérente", () => {
    expect(erreursSaisieProjet(saisie())).toEqual({});
    expect(raisonRefusSaisieProjet(saisie())).toBeNull();
  });

  it("nomme le premier champ fautif dans l'ordre du formulaire", () => {
    const erreurs = erreursSaisieProjet(
      saisie({
        titre: " ",
        slug: "Villa Bastos",
        resume: " ",
        localisation: " ",
        sectionId: "pas-un-identifiant",
      })
    );

    expect(erreurs.titre).toContain("titre");
    expect(erreurs.slug).toContain("adresse");
    expect(erreurs.resume).toContain("résumé");
    expect(erreurs.localisation).toContain("localisation");
    expect(erreurs.sectionId).toContain("section");
    expect(raisonRefusSaisieProjet(saisie({ titre: " " }))).toBe(erreurs.titre);
  });

  it("borne le titre, le résumé, la localisation et la surface", () => {
    const erreurs = erreursSaisieProjet(
      saisie({
        titre: "a".repeat(LONGUEUR_TITRE_PROJET_MAX + 1),
        resume: "a".repeat(LONGUEUR_RESUME_PROJET_MAX + 1),
        localisation: "a".repeat(LONGUEUR_LOCALISATION_MAX + 1),
        surface: "a".repeat(LONGUEUR_SURFACE_MAX + 1),
      })
    );

    expect(erreurs.titre).toContain("titre");
    expect(erreurs.resume).toContain("résumé");
    expect(erreurs.localisation).toContain("localisation");
    expect(erreurs.surface).toContain("surface");
  });

  it("refuse une description vide quand elle est présente", () => {
    expect(erreursSaisieProjet(saisie({ description: "  " })).description).toBeDefined();
    expect(erreursSaisieProjet(saisie({ description: null })).description).toBeUndefined();
  });

  it("refuse une année non entière ou hors bornes", () => {
    expect(erreursSaisieProjet(saisie({ annee: 2025.5 })).annee).toBeDefined();
    expect(erreursSaisieProjet(saisie({ annee: ANNEE_MIN - 1 })).annee).toBeDefined();
    expect(erreursSaisieProjet(saisie({ annee: ANNEE_MAX + 1 })).annee).toBeDefined();
    expect(erreursSaisieProjet(saisie({ annee: null })).annee).toBeUndefined();
  });

  it("refuse une galerie qui répète une image ou contient la couverture", () => {
    expect(erreursSaisieProjet(saisie({ galerie: [IMAGE_2, IMAGE_2] })).galerie).toContain(
      "plusieurs fois"
    );
    expect(erreursSaisieProjet(saisie({ galerie: [IMAGE] })).galerie).toContain("couverture");
    expect(erreursSaisieProjet(saisie({ galerie: [IMAGE, IMAGE_2] })).galerie).toContain(
      "couverture"
    );
  });

  it("borne la galerie et les contenus associés", () => {
    const galerie = Array.from({ length: GALERIE_MAX + 1 }, (_, rang) =>
      `c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c${String(rang).padStart(2, "0")}`
    );
    const contenus = Array.from({ length: CONTENUS_ASSOCIES_MAX + 1 }, (_, rang) =>
      `0c1e2d3a-${String(rang + 1).padStart(4, "0")}-4b5c-8d9e-${String(rang + 1).padStart(12, "0")}`
    );

    expect(erreursSaisieProjet(saisie({ galerie })).galerie).toContain("12");
    expect(erreursSaisieProjet(saisie({ contenusAssocies: contenus })).contenusAssocies).toContain(
      "8"
    );
  });

  it("refuse des contenus associés en double", () => {
    expect(
      erreursSaisieProjet(saisie({ contenusAssocies: [CONTENU, CONTENU] })).contenusAssocies
    ).toContain("plusieurs fois");
  });

  it("refuse une catégorie ou une couverture mal formée", () => {
    expect(erreursSaisieProjet(saisie({ categorieId: "x" })).categorieId).toBeDefined();
    expect(erreursSaisieProjet(saisie({ couvertureMediaId: "x" })).couvertureMediaId).toBeDefined();
  });
});

describe("publication d'un projet", () => {
  it("accepte un projet complet, publié ou non", () => {
    expect(raisonRefusPublicationProjet(projet())).toBeNull();
    expect(
      raisonRefusPublicationProjet(projet({ statut: "BROUILLON", publieLe: null }))
    ).toBeNull();
  });

  it("refuse un projet archivé", () => {
    expect(
      raisonRefusPublicationProjet(
        projet({ statut: "ARCHIVE", publieLe: null, supprimeLe: "2026-10-01T09:00:00.000Z" })
      )
    ).toContain("archivé");
  });

  it("refuse un projet sans titre, sans slug ou sans section", () => {
    expect(raisonRefusPublicationProjet(projet({ titre: " " }))).toContain("titre");
    expect(raisonRefusPublicationProjet(projet({ slug: "Villa Bastos" }))).toContain("slug");
    expect(raisonRefusPublicationProjet(projet({ sectionId: "x" }))).toContain("section");
  });

  it("refuse un projet sans résumé ou sans localisation", () => {
    expect(raisonRefusPublicationProjet(projet({ resume: " " }))).toContain("résumé");
    expect(raisonRefusPublicationProjet(projet({ localisation: " " }))).toContain("localisation");
  });

  it("refuse un projet sans couverture", () => {
    expect(raisonRefusPublicationProjet(projet({ couvertureMediaId: null }))).toContain(
      "couverture"
    );
  });
});

describe("filtrage et tri de la liste", () => {
  const projets = [
    projet({
      id: "0f1e2d3a-0001-4c5d-8e9f-000000000001",
      titre: "Villa Bastos",
      slug: "villa-bastos",
      resume: "Villa contemporaine à Bastos.",
      localisation: "Bastos, Yaoundé",
      sectionId: SECTION,
      categorieId: CATEGORIE,
      statut: "PUBLIE",
      misAJourLe: "2026-10-20T09:00:00.000Z",
    }),
    projet({
      id: "0f1e2d3a-0002-4c5d-8e9f-000000000002",
      titre: "Duplex Simbock",
      slug: "duplex-simbock",
      resume: "Duplex jumelé livré clé en main.",
      localisation: "Simbock, Yaoundé",
      sectionId: AUTRE_SECTION,
      categorieId: null,
      statut: "BROUILLON",
      publieLe: null,
      misAJourLe: "2026-10-21T09:00:00.000Z",
    }),
    projet({
      id: "0f1e2d3a-0003-4c5d-8e9f-000000000003",
      titre: "Table de réunion",
      slug: "table-reunion",
      resume: "Mobilier de bureau en padouk.",
      localisation: "Atelier, Yaoundé",
      sectionId: AUTRE_SECTION,
      categorieId: null,
      statut: "ARCHIVE",
      publieLe: null,
      supprimeLe: "2026-10-22T09:00:00.000Z",
      misAJourLe: "2026-10-22T09:00:00.000Z",
    }),
  ];

  it("cherche sans accents dans le titre, le résumé, le lieu et l'adresse", () => {
    expect(filtrerProjets(projets, filtres({ recherche: "EBENISTERIE" }))).toHaveLength(0);
    expect(filtrerProjets(projets, filtres({ recherche: "simbock" }))).toHaveLength(1);
    expect(filtrerProjets(projets, filtres({ recherche: "reunion" }))).toHaveLength(1);
    expect(filtrerProjets(projets, filtres({ recherche: "yaounde" }))).toHaveLength(3);
  });

  it("combine section, catégorie et statut", () => {
    expect(filtrerProjets(projets, filtres({ section: SECTION }))).toHaveLength(1);
    expect(filtrerProjets(projets, filtres({ section: SECTION, categorie: CATEGORIE }))).toHaveLength(
      1
    );
    expect(filtrerProjets(projets, filtres({ statut: "BROUILLON" }))).toHaveLength(1);
    expect(
      filtrerProjets(projets, filtres({ section: AUTRE_SECTION, statut: "ARCHIVE" }))
    ).toHaveLength(1);
  });

  it("conserve l'ordre reçu et trie par dernière modification puis titre", () => {
    expect(filtrerProjets(projets, filtres()).map((item) => item.titre)).toEqual([
      "Villa Bastos",
      "Duplex Simbock",
      "Table de réunion",
    ]);

    expect(trierProjets(projets).map((item) => item.titre)).toEqual([
      "Table de réunion",
      "Duplex Simbock",
      "Villa Bastos",
    ]);
  });
});

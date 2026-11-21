import { describe, expect, it } from "vitest";

import {
  FILTRES_PROJETS_VIDES,
  schemaFiltresProjets,
  schemaProjetPortfolio,
  schemaSaisieProjetPortfolio,
} from "../portfolio";

import type { ProjetPortfolio, SaisieProjetPortfolio } from "../portfolio";

/**
 * Le schéma est la frontière : un DTO qui décrit un état impossible ne doit
 * jamais atteindre un écran, même si le magasin a un défaut. Les tests portent
 * sur les invariants que le formulaire ne peut pas garantir seul — dates et
 * statut, couverture publiée, composition de la galerie.
 */

const SECTION = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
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

function erreurs(partiel: Partial<ProjetPortfolio>): string[] {
  const resultat = schemaProjetPortfolio.safeParse(projet(partiel));
  return resultat.success ? [] : resultat.error.issues.map((issue) => issue.path.join("."));
}

describe("schemaProjetPortfolio", () => {
  it("accepte un projet publié complet", () => {
    expect(schemaProjetPortfolio.safeParse(projet()).success).toBe(true);
  });

  it("refuse un statut inconnu", () => {
    expect(erreurs({ statut: "EN_ATTENTE" as ProjetPortfolio["statut"] })).toContain("statut");
  });

  it("exige la date de publication pour un publié, et seulement pour lui", () => {
    expect(erreurs({ publieLe: null })).toContain("publieLe");
    expect(erreurs({ statut: "BROUILLON", publieLe: "2026-10-01T09:00:00.000Z" })).toContain(
      "publieLe"
    );
  });

  it("exige la date d'archivage pour un archivé, et seulement pour lui", () => {
    expect(
      erreurs({ statut: "ARCHIVE", publieLe: null, supprimeLe: null })
    ).toContain("supprimeLe");
    expect(
      erreurs({
        statut: "BROUILLON",
        publieLe: null,
        supprimeLe: "2026-10-01T09:00:00.000Z",
      })
    ).toContain("supprimeLe");
  });

  it("refuse un projet publié sans couverture", () => {
    expect(erreurs({ couvertureMediaId: null })).toContain("couvertureMediaId");
  });

  it("refuse une couverture répétée dans la galerie", () => {
    expect(erreurs({ galerie: [IMAGE] })).toContain("galerie");
  });

  it("refuse une galerie avec doublon", () => {
    expect(erreurs({ galerie: [IMAGE_2, IMAGE_2] })).toContain("galerie");
  });

  it("refuse des contenus associés en double", () => {
    expect(erreurs({ contenusAssocies: [CONTENU, CONTENU] })).toContain("contenusAssocies");
  });

  it("refuse une année hors bornes", () => {
    expect(erreurs({ annee: 1800 })).toContain("annee");
    expect(erreurs({ annee: 2200 })).toContain("annee");
    expect(erreurs({ annee: 2025.5 })).toContain("annee");
  });

  it("refuse un identifiant mal formé", () => {
    expect(erreurs({ sectionId: "pas-un-uuid" })).toContain("sectionId");
  });
});

describe("schemaSaisieProjetPortfolio", () => {
  it("accepte une saisie complète", () => {
    expect(schemaSaisieProjetPortfolio.safeParse(saisie()).success).toBe(true);
  });

  it("ignore les champs de statut et de dates envoyés par le formulaire", () => {
    const resultat = schemaSaisieProjetPortfolio.parse({
      ...saisie(),
      statut: "PUBLIE",
      publieLe: "2026-10-01T09:00:00.000Z",
      creeLe: "2026-09-01T09:00:00.000Z",
    });

    expect(resultat).not.toHaveProperty("statut");
    expect(resultat).not.toHaveProperty("publieLe");
    expect(resultat).not.toHaveProperty("creeLe");
  });

  it("refuse une couverture dans la galerie et les doublons", () => {
    expect(schemaSaisieProjetPortfolio.safeParse(saisie({ galerie: [IMAGE] })).success).toBe(
      false
    );
    expect(
      schemaSaisieProjetPortfolio.safeParse(saisie({ galerie: [IMAGE_2, IMAGE_2] })).success
    ).toBe(false);
    expect(
      schemaSaisieProjetPortfolio.safeParse(saisie({ contenusAssocies: [CONTENU, CONTENU] }))
        .success
    ).toBe(false);
  });

  it("refuse un texte facultatif vide", () => {
    expect(schemaSaisieProjetPortfolio.safeParse(saisie({ description: " " })).success).toBe(
      false
    );
    expect(schemaSaisieProjetPortfolio.safeParse(saisie({ surface: " " })).success).toBe(false);
  });
});

describe("schemaFiltresProjets", () => {
  it("accepte les filtres vides", () => {
    expect(schemaFiltresProjets.safeParse(FILTRES_PROJETS_VIDES).success).toBe(true);
  });

  it("refuse un statut inconnu et un identifiant mal formé", () => {
    expect(
      schemaFiltresProjets.safeParse({ ...FILTRES_PROJETS_VIDES, statut: "EN_ATTENTE" }).success
    ).toBe(false);
    expect(
      schemaFiltresProjets.safeParse({ ...FILTRES_PROJETS_VIDES, section: "x" }).success
    ).toBe(false);
  });

  it("accepte une recherche et un statut", () => {
    expect(
      schemaFiltresProjets.safeParse({
        ...FILTRES_PROJETS_VIDES,
        recherche: "villa",
        statut: "PUBLIE",
      }).success
    ).toBe(true);
  });
});

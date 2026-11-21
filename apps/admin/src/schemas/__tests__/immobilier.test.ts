import { describe, expect, it } from "vitest";

import {
  FILTRES_BIENS_VIDES,
  schemaFiltresBiens,
  schemaBienImmobilier,
  schemaSaisieBien,
  schemaSaisieCreationBien,
} from "../immobilier";

import type { BienImmobilier, SaisieBien } from "../immobilier";

const IDENTIFIANT_COUVERTURE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07";
const IDENTIFIANT_DOCUMENT = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d";
const IDENTIFIANT_IMAGE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0c";

function saisieValide(overrides: Partial<SaisieBien> = {}): SaisieBien {
  return {
    titre: "Appartement T3 centre-ville",
    typeTransaction: "VENTE",
    localisation: "Dakar, Plateau",
    quartier: "Plateau",
    prixFcfa: 45_000_000,
    surfaceM2: 85,
    nbPieces: 4,
    nbChambres: 3,
    description: "Bel appartement traversant, trois chambres.",
    documentsJuridiques: [],
    couvertureMediaId: IDENTIFIANT_COUVERTURE,
    galerie: [],
    ...overrides,
  };
}

function bienValide(overrides: Partial<BienImmobilier> = {}): BienImmobilier {
  return {
    id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0b01",
    reference: "IM-APT-DKR-03",
    ...saisieValide(),
    nbVentes: 0,
    statut: "BROUILLON",
    publieLe: null,
    creeLe: "2026-10-12T08:00:00.000Z",
    misAJourLe: "2026-10-20T09:00:00.000Z",
    supprimeLe: null,
    ...overrides,
  };
}

describe("Saisie d'un bien", () => {
  it("accepte une saisie complète", () => {
    expect(schemaSaisieBien.safeParse(saisieValide()).success).toBe(true);
  });

  it("refuse un titre vide, un type inconnu et un prix négatif", () => {
    expect(schemaSaisieBien.safeParse(saisieValide({ titre: "   " })).success).toBe(false);
    expect(
      schemaSaisieBien.safeParse(
        saisieValide({ typeTransaction: "ECHANGE" as never })
      ).success
    ).toBe(false);
    expect(schemaSaisieBien.safeParse(saisieValide({ prixFcfa: -1 })).success).toBe(false);
    expect(schemaSaisieBien.safeParse(saisieValide({ prixFcfa: 10.5 })).success).toBe(false);
  });

  it("refuse des documents juridiques en doublon", () => {
    const refus = schemaSaisieBien.safeParse(
      saisieValide({
        documentsJuridiques: [IDENTIFIANT_DOCUMENT, IDENTIFIANT_DOCUMENT],
      })
    );
    expect(refus.success).toBe(false);
    expect(refus.success ? [] : refus.error.issues[0]!.path).toEqual([
      "documentsJuridiques",
    ]);
  });

  it("refuse une galerie contenant la couverture", () => {
    const refus = schemaSaisieBien.safeParse(
      saisieValide({
        couvertureMediaId: IDENTIFIANT_IMAGE,
        galerie: [IDENTIFIANT_IMAGE],
      })
    );
    expect(refus.success).toBe(false);
  });

  it("n'accepte jamais un champ de statut ni de ventes", () => {
    const brut = { ...saisieValide(), statut: "PUBLIE", nbVentes: 5 };
    const parsé = schemaSaisieBien.safeParse(brut);
    expect(parsé.success).toBe(true);
    if (parsé.success) {
      const données: Record<string, unknown> = parsé.data;
      expect(données.statut).toBeUndefined();
      expect(données.nbVentes).toBeUndefined();
    }
  });
});

describe("Saisie de création : la référence appartient à la création seule", () => {
  it("exige une référence au format technique", () => {
    expect(
      schemaSaisieCreationBien.safeParse({
        ...saisieValide(),
        reference: "IM-APT-DKR-03",
      }).success
    ).toBe(true);
    expect(
      schemaSaisieCreationBien.safeParse({ ...saisieValide(), reference: "im-apt" }).success
    ).toBe(false);
    expect(schemaSaisieCreationBien.safeParse(saisieValide()).success).toBe(false);
  });
});

describe("DTO du bien", () => {
  it("accepte un bien complet et cohérent", () => {
    expect(schemaBienImmobilier.safeParse(bienValide()).success).toBe(true);
  });

  it("impose la correspondance statut ⇔ dates", () => {
    expect(
      schemaBienImmobilier.safeParse(
        bienValide({ statut: "BROUILLON", publieLe: null })
      ).success
    ).toBe(true);
    expect(
      schemaBienImmobilier.safeParse(
        bienValide({ statut: "PUBLIE", publieLe: null })
      ).success
    ).toBe(false);
    expect(
      schemaBienImmobilier.safeParse(
        bienValide({
          statut: "BROUILLON",
          publieLe: "2026-10-15T10:00:00.000Z",
        })
      ).success
    ).toBe(false);
    expect(
      schemaBienImmobilier.safeParse(
        bienValide({ statut: "ARCHIVE", supprimeLe: null, publieLe: null })
      ).success
    ).toBe(false);
  });

  it("impose une couverture à un bien publié", () => {
    expect(
      schemaBienImmobilier.safeParse(
        bienValide({ couvertureMediaId: null, statut: "PUBLIE" })
      ).success
    ).toBe(false);
  });

  it("refuse une référence hors format dans le DTO", () => {
    expect(schemaBienImmobilier.safeParse(bienValide({ reference: "im-apt" })).success).toBe(false);
  });
});

describe("Filtres de la liste", () => {
  it("valide les filtres et refuse un type inconnu", () => {
    expect(schemaFiltresBiens.safeParse(FILTRES_BIENS_VIDES).success).toBe(true);
    expect(
      schemaFiltresBiens.safeParse({
        recherche: "appartement",
        type: "VENTE",
        statut: null,
      }).success
    ).toBe(true);
    expect(
      schemaFiltresBiens.safeParse({ recherche: "", type: "ECHANGE", statut: null }).success
    ).toBe(false);
  });
});

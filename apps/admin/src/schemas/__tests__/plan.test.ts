import { describe, expect, it } from "vitest";

import { FILTRES_PLANS_VIDES, schemaFiltresPlans, schemaPlan, schemaSaisieCreationPlan, schemaSaisiePlan } from "../plan";

import type { Plan, SaisiePlan } from "../plan";

/**
 * Frontières du catalogue des plans (cahier §20).
 *
 * La saisie de création porte la référence, celle d'édition non : le type
 * lui-même interdit de changer l'identité technique du plan, comme pour le
 * code des sections. Le compteur `nbVentes` n'existe que dans le DTO : il
 * appartient au domaine commerce, jamais à un formulaire.
 */

const IDENTIFIANT_COVERAGE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07";
const IDENTIFIANT_DOCUMENT = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d";
const IDENTIFIANT_IMAGE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c04";

function saisieValide(overrides: Partial<SaisiePlan> = {}): SaisiePlan {
  return {
    titre: "Villa R+1 patio padouk",
    typeBatiment: "villa",
    prixFcfa: 4_500_000,
    superficieM2: 340,
    nbNiveaux: 2,
    nbChambres: 5,
    nbSallesDeBain: 4,
    description: "Villa contemporaine R+1, structure béton armé et menuiseries en padouk.",
    caracteristiques: ["Patio ventilé", "Menuiseries padouk"],
    couvertureMediaId: IDENTIFIANT_COVERAGE,
    fichierMediaId: IDENTIFIANT_DOCUMENT,
    galerie: [],
    ...overrides,
  };
}

function planValide(overrides: Partial<Plan> = {}): Plan {
  return {
    id: "1f0a2b3c-4d5e-4f6a-8b9c-0d1e2f3a4b01",
    reference: "ST-VILLA-R1-PAD",
    ...saisieValide(),
    nbVentes: 3,
    statut: "PUBLIE",
    publieLe: "2026-10-15T10:00:00.000Z",
    creeLe: "2026-10-10T08:00:00.000Z",
    misAJourLe: "2026-10-20T09:00:00.000Z",
    supprimeLe: null,
    ...overrides,
  };
}

describe("Saisie d'un plan", () => {
  it("accepte une saisie complète", () => {
    expect(schemaSaisiePlan.safeParse(saisieValide()).success).toBe(true);
  });

  it("refuse un titre vide, un type inconnu et un prix négatif", () => {
    expect(schemaSaisiePlan.safeParse(saisieValide({ titre: "   " })).success).toBe(false);
    expect(
      schemaSaisiePlan.safeParse(saisieValide({ typeBatiment: "gratte-ciel" as never })).success
    ).toBe(false);
    expect(schemaSaisiePlan.safeParse(saisieValide({ prixFcfa: -1 })).success).toBe(false);
    expect(schemaSaisiePlan.safeParse(saisieValide({ prixFcfa: 10.5 })).success).toBe(false);
  });

  it("exige des mesures entières positives", () => {
    expect(schemaSaisiePlan.safeParse(saisieValide({ superficieM2: -1 })).success).toBe(false);
    expect(schemaSaisiePlan.safeParse(saisieValide({ nbNiveaux: 1.5 })).success).toBe(false);
    expect(schemaSaisiePlan.safeParse(saisieValide({ nbChambres: -1 })).success).toBe(false);
    expect(schemaSaisiePlan.safeParse(saisieValide({ nbSallesDeBain: 2.5 })).success).toBe(false);
  });

  it("refuse des caractéristiques en doublon à casse près", () => {
    const refus = schemaSaisiePlan.safeParse(
      saisieValide({ caracteristiques: ["Patio ventilé", "patio ventilé"] })
    );
    expect(refus.success).toBe(false);
    expect(refus.success ? [] : refus.error.issues[0]!.path).toEqual(["caracteristiques"]);
  });

  it("refuse une galerie contenant la couverture", () => {
    const refus = schemaSaisiePlan.safeParse(
      saisieValide({
        couvertureMediaId: IDENTIFIANT_IMAGE,
        galerie: [IDENTIFIANT_IMAGE],
      })
    );
    expect(refus.success).toBe(false);
  });

  it("n'accepte jamais un champ de statut ni de ventes", () => {
    const brut = { ...saisieValide(), statut: "PUBLIE", nbVentes: 5 };
    const parsé = schemaSaisiePlan.safeParse(brut);
    expect(parsé.success).toBe(true);
    if (parsé.success) {
      // Zod retire les clés inconnues : elles ne peuvent pas entrer dans le type.
      const données: Record<string, unknown> = parsé.data;
      expect(données.statut).toBeUndefined();
      expect(données.nbVentes).toBeUndefined();
    }
  });
});

describe("Saisie de création : la référence appartient à la création seule", () => {
  it("exige une référence au format technique", () => {
    expect(schemaSaisieCreationPlan.safeParse({ ...saisieValide(), reference: "ST-VILLA-R1-PAD" }).success).toBe(
      true
    );
    expect(schemaSaisieCreationPlan.safeParse({ ...saisieValide(), reference: "st-villa" }).success).toBe(
      false
    );
    expect(schemaSaisieCreationPlan.safeParse(saisieValide()).success).toBe(false);
  });
});

describe("DTO du plan", () => {
  it("accepte un plan complet et cohérent", () => {
    expect(schemaPlan.safeParse(planValide()).success).toBe(true);
  });

  it("impose la correspondance statut ⇔ dates", () => {
    expect(
      schemaPlan.safeParse(planValide({ statut: "BROUILLON", publieLe: null })).success
    ).toBe(true);
    expect(
      schemaPlan.safeParse(planValide({ statut: "PUBLIE", publieLe: null })).success
    ).toBe(false);
    expect(
      schemaPlan.safeParse(
        planValide({ statut: "BROUILLON", publieLe: "2026-10-15T10:00:00.000Z" })
      ).success
    ).toBe(false);
    expect(
      schemaPlan.safeParse(
        planValide({ statut: "ARCHIVE", supprimeLe: null, publieLe: null })
      ).success
    ).toBe(false);
  });

  it("impose une couverture à un plan publié", () => {
    expect(
      schemaPlan.safeParse(planValide({ couvertureMediaId: null })).success
    ).toBe(false);
  });

  it("porte nbVentes sans jamais l'accepter depuis une saisie", () => {
    expect(schemaPlan.safeParse(planValide({ nbVentes: -1 })).success).toBe(false);
  });

  it("refuse une référence hors format dans le DTO", () => {
    expect(schemaPlan.safeParse(planValide({ reference: "st-villa" })).success).toBe(false);
  });
});

describe("Filtres de la liste", () => {
  it("valide les filtres et refuse un type inconnu", () => {
    expect(schemaFiltresPlans.safeParse(FILTRES_PLANS_VIDES).success).toBe(true);
    expect(
      schemaFiltresPlans.safeParse({ recherche: "villa", type: "villa", statut: null }).success
    ).toBe(true);
    expect(
      schemaFiltresPlans.safeParse({ recherche: "", type: "gratte-ciel", statut: null }).success
    ).toBe(false);
  });
});

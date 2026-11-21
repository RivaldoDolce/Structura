import { describe, expect, it } from "vitest";

import {
  FILTRES_DEVIS_VIDES,
  schemaDevis,
  schemaFiltresDevis,
  schemaSaisieCreationDevis,
  schemaSaisieDevis,
} from "../devis";

import type { Devis, SaisieDevis } from "../devis";

function saisieValide(overrides: Partial<SaisieDevis> = {}): SaisieDevis {
  return {
    leadId: null,
    clientNom: "M. Diaw Bâtiment",
    clientEmail: "diaw@exemple.sn",
    clientTelephone: "+221 77 123 45 67",
    montantEstime: 15_000_000,
    montantFinal: null,
    expiration: "2026-11-30",
    pdf: null,
    notes: "Devis pour villa R+1",
    historique: null,
    ...overrides,
  };
}

function devisValide(overrides: Partial<Devis> = {}): Devis {
  return {
    id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0d01",
    reference: "DV-2026-001",
    ...saisieValide(),
    statut: "RECU",
    creeLe: "2026-10-12T08:00:00.000Z",
    misAJourLe: "2026-10-20T09:00:00.000Z",
    ...overrides,
  };
}

describe("Saisie d'un devis", () => {
  it("accepte une saisie complète", () => {
    expect(schemaSaisieDevis.safeParse(saisieValide()).success).toBe(true);
  });

  it("refuse un nom vide, un email invalide et un montant négatif", () => {
    expect(schemaSaisieDevis.safeParse(saisieValide({ clientNom: "  " })).success).toBe(
      false
    );
    expect(
      schemaSaisieDevis.safeParse(saisieValide({ clientEmail: "invalide" })).success
    ).toBe(false);
    expect(schemaSaisieDevis.safeParse(saisieValide({ montantEstime: -1 })).success).toBe(
      false
    );
  });

  it("refuse une date d'expiration qui n'est pas une date civile", () => {
    expect(
      schemaSaisieDevis.safeParse(saisieValide({ expiration: "2026-02-31" })).success
    ).toBe(false);
    expect(
      schemaSaisieDevis.safeParse(saisieValide({ expiration: "30/11/2026" })).success
    ).toBe(false);
  });

  it("n'accepte ni statut ni référence dans l'édition", () => {
    expect(
      schemaSaisieDevis.safeParse({ ...saisieValide(), statut: "ACCEPTE" }).success
    ).toBe(false);
    expect(
      schemaSaisieDevis.safeParse({ ...saisieValide(), reference: "DV-2026-009" }).success
    ).toBe(false);
  });
});

describe("Saisie de création : la référence appartient à la création seule", () => {
  it("exige une référence au format technique", () => {
    expect(
      schemaSaisieCreationDevis.safeParse({
        ...saisieValide(),
        reference: "DV-2026-001",
      }).success
    ).toBe(true);
    expect(
      schemaSaisieCreationDevis.safeParse({
        ...saisieValide(),
        reference: "dv-2026-001",
      }).success
    ).toBe(false);
    expect(schemaSaisieCreationDevis.safeParse(saisieValide()).success).toBe(false);
  });
});

describe("DTO du devis", () => {
  it("accepte un devis complet et cohérent", () => {
    expect(schemaDevis.safeParse(devisValide()).success).toBe(true);
  });

  it("exige un montant final pour un devis accepté", () => {
    expect(
      schemaDevis.safeParse(
        devisValide({ statut: "ACCEPTE", montantFinal: null })
      ).success
    ).toBe(false);
    expect(
      schemaDevis.safeParse(
        devisValide({ statut: "ACCEPTE", montantFinal: 15_000_000 })
      ).success
    ).toBe(true);
  });

  it("refuse une référence hors format et un statut inconnu", () => {
    expect(schemaDevis.safeParse(devisValide({ reference: "dv-001" })).success).toBe(
      false
    );
    expect(
      schemaDevis.safeParse({ ...devisValide(), statut: "BROUILLON" }).success
    ).toBe(false);
  });
});

describe("Filtres de la liste", () => {
  it("valide les filtres et refuse un statut inconnu", () => {
    expect(schemaFiltresDevis.safeParse(FILTRES_DEVIS_VIDES).success).toBe(true);
    expect(
      schemaFiltresDevis.safeParse({ recherche: "diaw", statut: "ACCEPTE" }).success
    ).toBe(true);
    expect(
      schemaFiltresDevis.safeParse({ recherche: "", statut: "BROUILLON" }).success
    ).toBe(false);
  });
});

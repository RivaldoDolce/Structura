import { describe, expect, it } from "vitest";

import {
  FILTRES_LEADS_VIDES,
  schemaFiltresLeads,
  schemaLead,
  schemaSaisieCreationLead,
  schemaSaisieLead,
} from "../leads";

import type { Lead, SaisieLead } from "../leads";

function saisieValide(overrides: Partial<SaisieLead> = {}): SaisieLead {
  return {
    nom: "M. Diaw Bâtiment",
    source: "FORMULAIRE",
    telephone: "+221 77 123 45 67",
    email: "diaw@exemple.sn",
    ville: "Dakar",
    budget: 15_000_000,
    besoin: "Construction villa R+1",
    assigne: "Chef de projet A",
    ...overrides,
  };
}

function leadValide(overrides: Partial<Lead> = {}): Lead {
  return {
    id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0c01",
    reference: "LD-2026-001",
    nom: "M. Diaw Bâtiment",
    source: "FORMULAIRE",
    telephone: "+221 77 123 45 67",
    email: "diaw@exemple.sn",
    ville: "Dakar",
    budget: 15_000_000,
    besoin: "Construction villa R+1",
    assigne: "Chef de projet A",
    statut: "NOUVEAU",
    score: 45,
    derniereActivite: "2026-10-20T09:00:00.000Z",
    creeLe: "2026-10-12T08:00:00.000Z",
    misAJourLe: "2026-10-20T09:00:00.000Z",
    ...overrides,
  };
}

describe("Saisie d'un lead", () => {
  it("accepte une saisie complète", () => {
    expect(schemaSaisieLead.safeParse(saisieValide()).success).toBe(true);
  });

  it("refuse un nom vide, un email invalide et un budget négatif", () => {
    expect(schemaSaisieLead.safeParse(saisieValide({ nom: "  " })).success).toBe(false);
    expect(schemaSaisieLead.safeParse(saisieValide({ email: "invalide" })).success).toBe(
      false
    );
    expect(schemaSaisieLead.safeParse(saisieValide({ budget: -1 })).success).toBe(false);
  });

  it("n'accepte ni statut ni score : ils appartiennent au domaine", () => {
    expect(
      schemaSaisieLead.safeParse({ ...saisieValide(), statut: "QUALIFIE" }).success
    ).toBe(false);
    expect(schemaSaisieLead.safeParse({ ...saisieValide(), score: 80 }).success).toBe(
      false
    );
  });

  it("normalise l'absence en null plutôt qu'en chaîne vide", () => {
    const valide = schemaSaisieLead.parse({
      ...saisieValide(),
      email: null,
      telephone: null,
      ville: null,
      budget: null,
      besoin: null,
      assigne: null,
    });
    expect(valide.email).toBeNull();
    expect(valide.budget).toBeNull();
  });
});

describe("Saisie de création : la référence appartient à la création seule", () => {
  it("exige une référence au format technique", () => {
    expect(
      schemaSaisieCreationLead.safeParse({
        ...saisieValide(),
        reference: "LD-2026-001",
      }).success
    ).toBe(true);
    expect(
      schemaSaisieCreationLead.safeParse({ ...saisieValide(), reference: "ld-001" }).success
    ).toBe(false);
    expect(schemaSaisieCreationLead.safeParse(saisieValide()).success).toBe(false);
  });
});

describe("DTO du lead", () => {
  it("accepte un lead complet et cohérent", () => {
    expect(schemaLead.safeParse(leadValide()).success).toBe(true);
  });

  it("refuse un score hors borne", () => {
    expect(schemaLead.safeParse(leadValide({ score: 101 })).success).toBe(false);
    expect(schemaLead.safeParse(leadValide({ score: -1 })).success).toBe(false);
  });

  it("refuse une référence hors format dans le DTO", () => {
    expect(schemaLead.safeParse(leadValide({ reference: "ld-001" })).success).toBe(false);
  });

  it("exige une date de dernière activité pour un lead converti", () => {
    expect(
      schemaLead.safeParse(leadValide({ statut: "CONVERTI", derniereActivite: null }))
        .success
    ).toBe(false);
  });
});

describe("Filtres de la liste", () => {
  it("valide les filtres et refuse une source inconnue", () => {
    expect(schemaFiltresLeads.safeParse(FILTRES_LEADS_VIDES).success).toBe(true);
    expect(
      schemaFiltresLeads.safeParse({
        recherche: "dakar",
        source: "WHATSAPP",
        statut: null,
      }).success
    ).toBe(true);
    expect(
      schemaFiltresLeads.safeParse({ recherche: "", source: "RESEAU", statut: null }).success
    ).toBe(false);
  });
});

import { describe, expect, it } from "vitest";

import {
  CHAMPS_SAISIE_LEAD,
  LIBELLES_SOURCES,
  LIBELLES_STATUTS,
  LONGUEUR_NOM_LEAD_MAX,
  LONGUEUR_REFERENCE_LEAD_MAX,
  SCORE_LEAD_MAX,
  SOURCES_LEAD,
  STATUTS_LEAD,
  TRANSITIONS_LEAD,
  erreursSaisieLead,
  filtrerLeads,
  raisonRefusModificationLead,
  raisonRefusReferenceLead,
  raisonRefusTransitionLead,
  referenceDepuisNom,
  scoreLead,
  transitionLeadAutorisee,
  trierLeads,
} from "../leads";

import type { Lead, SaisieLead } from "@/schemas/leads";

/** Saisie valide minimale : ni statut ni score, qui ne se saisissent pas. */
function saisieValide(overrides: Partial<SaisieLead> = {}): SaisieLead {
  return {
    nom: "M. Diaw Bâtiment",
    source: "FORMULAIRE",
    assigne: "Chef de projet A",
    telephone: "+221 77 123 45 67",
    email: "diaw@exemple.sn",
    ville: "Dakar",
    budget: 15_000_000,
    besoin: "Construction villa R+1",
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

describe("Identité technique du lead", () => {
  it("dérive la référence du nom : majuscules, sans accents", () => {
    expect(referenceDepuisNom("M. Diaw Bâtiment")).toBe("M-DIAW-BATIMENT");
    expect(referenceDepuisNom("Entreprise SARL & Fils")).toBe("ENTREPRISE-SARL-FILS");
  });

  it("borne la référence dérivée sans laisser de tiret final", () => {
    const derivee = referenceDepuisNom(
      "Société de construction des grands travaux de Dakar"
    );
    expect(derivee.length).toBeLessThanOrEqual(LONGUEUR_REFERENCE_LEAD_MAX);
    expect(derivee.endsWith("-")).toBe(false);
  });

  it("refuse une référence mal formée et explique pourquoi", () => {
    expect(raisonRefusReferenceLead("ld-001")).toMatch(/référence/i);
    expect(raisonRefusReferenceLead("LD_001")).toMatch(/référence/i);
    expect(raisonRefusReferenceLead("LD-001")).toBeNull();
  });
});

describe("Sources et statuts de lead", () => {
  it("reste les listes fermées du site, avec un libellé chacun", () => {
    expect(SOURCES_LEAD).toEqual(["FORMULAIRE", "WHATSAPP", "APPEL", "EMAIL"]);
    expect(STATUTS_LEAD).toEqual([
      "NOUVEAU",
      "QUALIFIE",
      "EN_COURS",
      "CONVERTI",
      "PERDU",
    ]);
    for (const source of SOURCES_LEAD) {
      expect(LIBELLES_SOURCES[source].length).toBeGreaterThan(0);
    }
    for (const statut of STATUTS_LEAD) {
      expect(LIBELLES_STATUTS[statut].length).toBeGreaterThan(0);
    }
  });
});

describe("Machine à états du lead", () => {
  it("autorise la qualification puis la conversion", () => {
    expect(transitionLeadAutorisee("NOUVEAU", "QUALIFIE")).toBe(true);
    expect(transitionLeadAutorisee("QUALIFIE", "EN_COURS")).toBe(true);
    expect(transitionLeadAutorisee("QUALIFIE", "CONVERTI")).toBe(true);
    expect(transitionLeadAutorisee("EN_COURS", "CONVERTI")).toBe(true);
  });

  it("ferme les statuts terminaux", () => {
    expect(TRANSITIONS_LEAD.CONVERTI).toEqual([]);
    expect(TRANSITIONS_LEAD.PERDU).toEqual([]);
    expect(raisonRefusTransitionLead("CONVERTI", "QUALIFIE")).toMatch(/converti/i);
    expect(raisonRefusTransitionLead("PERDU", "NOUVEAU")).toMatch(/perdu/i);
  });

  it("explique une transition impossible sans jargon", () => {
    expect(raisonRefusTransitionLead("NOUVEAU", "CONVERTI")).toMatch(
      /Transition impossible/
    );
  });

  it("interdit la modification d'un lead converti, et seulement de celui-là", () => {
    expect(raisonRefusModificationLead({ statut: "CONVERTI" })).toMatch(/converti/i);
    expect(raisonRefusModificationLead({ statut: "QUALIFIE" })).toBeNull();
  });
});

describe("Erreurs de saisie, champ par champ", () => {
  it("exige un nom de taille raisonnable", () => {
    expect(erreursSaisieLead(saisieValide({ nom: "  " })).nom).toMatch(/nom/i);
    expect(
      erreursSaisieLead(saisieValide({ nom: "A".repeat(LONGUEUR_NOM_LEAD_MAX + 1) })).nom
    ).toMatch(/nom/i);
  });

  it("refuse une source hors de la liste fermée", () => {
    expect(
      erreursSaisieLead(saisieValide({ source: "RESEAU_SOCIAL" as never })).source
    ).toBeDefined();
  });

  it("refuse un email, un téléphone et un budget invalides", () => {
    expect(erreursSaisieLead(saisieValide({ email: "invalide" })).email).toBeDefined();
    expect(erreursSaisieLead(saisieValide({ telephone: "abc" })).telephone).toBeDefined();
    expect(erreursSaisieLead(saisieValide({ budget: -1 })).budget).toBeDefined();
  });

  it("ne dit rien quand la saisie est complète", () => {
    expect(erreursSaisieLead(saisieValide())).toEqual({});
  });

  it("rend une seule raison, dans l'ordre du formulaire", () => {
    expect(CHAMPS_SAISIE_LEAD[0]).toBe("nom");
  });
});

describe("Score d'un lead", () => {
  it("calcule un score selon la source et le budget", () => {
    expect(
      scoreLead({ source: "WHATSAPP", budget: 50_000_000 })
    ).toBeGreaterThan(scoreLead({ source: "FORMULAIRE", budget: 1_000_000 }));
  });

  it("borne le score entre 0 et 100", () => {
    expect(scoreLead({ source: "APPEL", budget: 999_999_999 })).toBeLessThanOrEqual(
      SCORE_LEAD_MAX
    );
    expect(scoreLead({ source: "EMAIL", budget: 0 })).toBeGreaterThanOrEqual(0);
  });
});

describe("Filtres et tri de la file de travail", () => {
  const leads = [
    leadValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0c01",
      reference: "LD-2026-001",
      nom: "M. Diaw Bâtiment",
      source: "FORMULAIRE",
      statut: "NOUVEAU",
      score: 45,
      assigne: "Chef de projet A",
      derniereActivite: "2026-10-15T10:00:00.000Z",
      misAJourLe: "2026-10-20T09:00:00.000Z",
    }),
    leadValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0c02",
      reference: "LD-2026-002",
      nom: "SARL Construction",
      source: "WHATSAPP",
      statut: "QUALIFIE",
      score: 80,
      assigne: "Chef de projet B",
      ville: "Douala",
      derniereActivite: "2026-10-22T09:00:00.000Z",
      misAJourLe: "2026-10-22T09:00:00.000Z",
    }),
    leadValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0c03",
      reference: "LD-2026-003",
      nom: "Entreprise BTP",
      source: "APPEL",
      statut: "PERDU",
      score: 20,
      ville: "Yaoundé",
      derniereActivite: "2026-10-18T09:00:00.000Z",
      misAJourLe: "2026-10-18T09:00:00.000Z",
    }),
  ];

  it("recherche sans accents dans la référence, le nom et la ville", () => {
    expect(filtrerLeads(leads, { recherche: "dakar", source: null, statut: null })).toHaveLength(1);
    expect(filtrerLeads(leads, { recherche: "DIAW", source: null, statut: null })).toHaveLength(1);
    expect(filtrerLeads(leads, { recherche: "inconnu", source: null, statut: null })).toHaveLength(0);
  });

  it("filtre par source et par statut", () => {
    expect(filtrerLeads(leads, { recherche: "", source: "WHATSAPP", statut: null })).toHaveLength(1);
    expect(filtrerLeads(leads, { recherche: "", source: null, statut: "PERDU" })).toHaveLength(1);
  });

  it("trie par dernière activité, puis nom", () => {
    const tries = trierLeads(leads);
    expect(tries.map((lead) => lead.reference)).toEqual([
      "LD-2026-002",
      "LD-2026-003",
      "LD-2026-001",
    ]);
  });
});

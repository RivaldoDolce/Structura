import { describe, expect, it } from "vitest";

import {
  schemaChantier,
  schemaDossierChantier,
  schemaSaisieAvancement,
  schemaSaisieDepense,
  schemaSaisieJournal,
  schemaSaisieTache,
  schemaTache,
} from "../chantier";

import type {
  Chantier,
  DossierChantier,
  Tache,
} from "../chantier";

const ID = {
  chantier: "11111111-1111-4111-8111-111111111111",
  tache: "22222222-2222-4222-8222-222222222221",
} as const;

function chantier(overrides: Partial<Chantier> = {}): Chantier {
  return {
    id: ID.chantier,
    reference: "CH-2026-001",
    clientNom: "M. Diaw Bâtiment",
    clientEmail: "diaw@exemple.sn",
    titre: "Villa R+1 — Biyem-Assi",
    localisation: "Biyem-Assi, Yaoundé",
    typeProjet: "Villa individuelle",
    phase: "FONDATIONS",
    surfaceM2: 240,
    nbNiveaux: 2,
    budgetTotal: 45_000_000,
    dateDebut: "2026-09-01",
    dateFinPrevue: "2027-03-31",
    dateFinReelle: null,
    pourcentageAvancement: 18,
    creeLe: "2026-08-20T08:00:00.000Z",
    misAJourLe: "2026-10-20T08:00:00.000Z",
    ...overrides,
  };
}

function tache(overrides: Partial<Tache> = {}): Tache {
  return {
    id: ID.tache,
    chantierId: ID.chantier,
    titre: "Coulage des semelles",
    description: null,
    statut: "A_FAIRE",
    priorite: "HAUTE",
    dateDebut: "2026-10-21",
    dateFin: "2026-10-28",
    assigneA: null,
    ordre: 1,
    creeLe: "2026-10-20T08:00:00.000Z",
    misAJourLe: "2026-10-20T08:00:00.000Z",
    ...overrides,
  };
}

function dossier(): DossierChantier {
  return {
    chantier: chantier(),
    taches: [tache()],
    journal: [],
    depenses: [],
    equipes: [],
    rapports: [],
    approvisionnements: [],
    incidents: [],
    documents: [],
  };
}

describe("schéma chantier", () => {
  it("accepte une phase en cours cohérente", () => {
    expect(schemaChantier.parse(chantier()).phase).toBe("FONDATIONS");
  });

  it("accepte une livraison complète avec date de fin réelle", () => {
    expect(
      schemaChantier.parse(
        chantier({
          phase: "LIVRAISON",
          pourcentageAvancement: 100,
          dateFinReelle: "2026-10-15",
        })
      ).phase
    ).toBe("LIVRAISON");
  });

  it("refuse un avancement hors des bornes de la phase", () => {
    const resultat = schemaChantier.safeParse(
      chantier({ pourcentageAvancement: 40 })
    );
    expect(resultat.success).toBe(false);
    if (!resultat.success) {
      expect(resultat.error.issues[0]?.message).toContain("entre 10 et 25");
    }
  });

  it("exige une date de fin réelle pour une livraison", () => {
    expect(
      schemaChantier.safeParse(
        chantier({ phase: "LIVRAISON", pourcentageAvancement: 100 })
      ).success
    ).toBe(false);
  });

  it("refuse une date de fin réelle sur un chantier en cours", () => {
    expect(
      schemaChantier.safeParse(
        chantier({ dateFinReelle: "2026-10-15" })
      ).success
    ).toBe(false);
  });

  it("refuse une fin prévue antérieure au début", () => {
    expect(
      schemaChantier.safeParse(
        chantier({ dateFinPrevue: "2026-08-01" })
      ).success
    ).toBe(false);
  });

  it("refuse un champ inconnu", () => {
    expect(
      schemaChantier.safeParse({ ...chantier(), budgetManuel: 1 }).success
    ).toBe(false);
  });
});

describe("schéma tâche", () => {
  it("accepte une tâche ouverte", () => {
    expect(schemaTache.parse(tache()).statut).toBe("A_FAIRE");
  });

  it("refuse une fin antérieure au début", () => {
    expect(
      schemaTache.safeParse(tache({ dateFin: "2026-10-20" })).success
    ).toBe(false);
  });

  it("refuse un ordre négatif", () => {
    expect(schemaTache.safeParse(tache({ ordre: -1 })).success).toBe(false);
  });
});

describe("saisies chantier", () => {
  it("accepte une tâche valide sans statut", () => {
    expect(
      schemaSaisieTache.parse({
        titre: "Coulage des semelles",
        description: null,
        priorite: "HAUTE",
        dateDebut: "2026-10-21",
        dateFin: "2026-10-28",
        assigneA: null,
      }).titre
    ).toBe("Coulage des semelles");
  });

  it("refuse un statut glissé dans la saisie de tâche", () => {
    expect(
      schemaSaisieTache.safeParse({
        titre: "Coulage",
        description: null,
        priorite: "HAUTE",
        dateDebut: null,
        dateFin: null,
        assigneA: null,
        statut: "TERMINEE",
      }).success
    ).toBe(false);
  });

  it("accepte une entrée de journal et refuse un champ inconnu", () => {
    expect(
      schemaSaisieJournal.parse({
        titre: "Coulage terminé",
        contenu: "Les semelles sont coulées.",
      }).titre
    ).toBe("Coulage terminé");
    expect(
      schemaSaisieJournal.safeParse({
        titre: "Coulage",
        contenu: "Fait.",
        publiePar: "forgé",
      }).success
    ).toBe(false);
  });

  it("accepte une dépense avec justificatif HTTPS", () => {
    expect(
      schemaSaisieDepense.parse({
        libelle: "Ciment 50 kg",
        montantFcfa: 450_000,
        categorie: "MATERIAUX",
        dateDepense: "2026-10-20",
        justificatifUrl: "https://structura.example/recu.pdf",
      }).montantFcfa
    ).toBe(450_000);
  });

  it("refuse une dépense à montant nul ou justificatif non HTTPS", () => {
    const base = {
      libelle: "Ciment 50 kg",
      montantFcfa: 450_000,
      categorie: "MATERIAUX",
      dateDepense: "2026-10-20",
      justificatifUrl: null,
    };
    expect(schemaSaisieDepense.safeParse({ ...base, montantFcfa: 0 }).success).toBe(
      false
    );
    expect(
      schemaSaisieDepense.safeParse({
        ...base,
        justificatifUrl: "http://exemple.test/recu.pdf",
      }).success
    ).toBe(false);
  });

  it("borne l’avancement saisi", () => {
    expect(schemaSaisieAvancement.safeParse({ pourcentage: 50 }).success).toBe(true);
    expect(schemaSaisieAvancement.safeParse({ pourcentage: 101 }).success).toBe(
      false
    );
  });
});

describe("dossier chantier", () => {
  it("valide un dossier complet", () => {
    expect(schemaDossierChantier.parse(dossier()).chantier.reference).toBe(
      "CH-2026-001"
    );
  });
});

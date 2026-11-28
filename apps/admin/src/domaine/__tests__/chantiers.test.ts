import { describe, expect, it } from "vitest";

import {
  avancementAjuste,
  avancementValidePourPhase,
  erreursSaisieDepense,
  erreursSaisieTache,
  filtrerChantiers,
  phasePrecedente,
  phaseSuivante,
  raisonRefusAvancement,
  raisonRefusChangementPhase,
  raisonRefusModificationTache,
  raisonRefusSaisieTache,
  raisonRefusTransitionTache,
  tachesEnRetard,
  tauxCompletionTaches,
  totalDepenses,
  transitionTacheAutorisee,
  trierChantiers,
  trierTaches,
  urlJustificatifValide,
} from "../chantiers";

import type { Chantier, DepenseChantier, Tache } from "@/schemas/chantier";

const ID = {
  chantier: "11111111-1111-4111-8111-111111111111",
  autreChantier: "11111111-1111-4111-8111-111111111112",
  tache: "22222222-2222-4222-8222-222222222221",
  autreTache: "22222222-2222-4222-8222-222222222222",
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
    description: "Semelles filantes côté nord.",
    statut: "A_FAIRE",
    priorite: "HAUTE",
    dateDebut: "2026-10-21",
    dateFin: "2026-10-28",
    assigneA: "Équipe gros œuvre",
    ordre: 1,
    creeLe: "2026-10-20T08:00:00.000Z",
    misAJourLe: "2026-10-20T08:00:00.000Z",
    ...overrides,
  };
}

function depense(overrides: Partial<DepenseChantier> = {}): DepenseChantier {
  return {
    id: "33333333-3333-4333-8333-333333333331",
    chantierId: ID.chantier,
    libelle: "Ciment 50 kg",
    montantFcfa: 450_000,
    categorie: "MATERIAUX",
    justificatifUrl: null,
    dateDepense: "2026-10-20",
    creeLe: "2026-10-20T08:00:00.000Z",
    ...overrides,
  };
}

describe("domaine chantiers — phases", () => {
  it("avance et recule d’une phase à la fois", () => {
    expect(phaseSuivante("ETUDE")).toBe("FONDATIONS");
    expect(phaseSuivante("FINITIONS")).toBe("LIVRAISON");
    expect(phaseSuivante("LIVRAISON")).toBeNull();
    expect(phasePrecedente("FONDATIONS")).toBe("ETUDE");
    expect(phasePrecedente("ETUDE")).toBeNull();
  });

  it("refuse de sauter une phase et de sortir de la livraison", () => {
    expect(raisonRefusChangementPhase("ETUDE", "ELEVATION")).toContain("saute");
    expect(raisonRefusChangementPhase("LIVRAISON", "FINITIONS")).toContain("livré");
    expect(raisonRefusChangementPhase("FONDATIONS", "ELEVATION")).toBeNull();
    expect(raisonRefusChangementPhase("ELEVATION", "FONDATIONS")).toBeNull();
  });

  it("borne l’avancement dans la phase", () => {
    expect(avancementValidePourPhase("FONDATIONS", 18)).toBe(true);
    expect(avancementValidePourPhase("FONDATIONS", 30)).toBe(false);
    expect(raisonRefusAvancement("FONDATIONS", 30)).toContain("10 et 25");
    expect(avancementAjuste("ELEVATION", 5)).toBe(25);
    expect(avancementAjuste("FONDATIONS", 90)).toBe(25);
    expect(avancementAjuste("LIVRAISON", 42)).toBe(100);
  });
});

describe("domaine chantiers — tâches", () => {
  it("suit les transitions autorisées et ferme les tâches terminales", () => {
    expect(transitionTacheAutorisee("A_FAIRE", "EN_COURS")).toBe(true);
    expect(transitionTacheAutorisee("EN_COURS", "EN_ATTENTE")).toBe(true);
    expect(transitionTacheAutorisee("EN_ATTENTE", "EN_COURS")).toBe(true);
    expect(transitionTacheAutorisee("TERMINEE", "EN_COURS")).toBe(false);
    expect(raisonRefusTransitionTache("TERMINEE", "EN_COURS")).toContain(
      "terminée"
    );
    expect(raisonRefusTransitionTache("ANNULEE", "EN_COURS")).toContain(
      "annulée"
    );
  });

  it("refuse de modifier une tâche close", () => {
    expect(raisonRefusModificationTache(tache({ statut: "EN_COURS" }))).toBeNull();
    expect(raisonRefusModificationTache(tache({ statut: "TERMINEE" }))).toContain(
      "terminée"
    );
    expect(raisonRefusModificationTache(tache({ statut: "ANNULEE" }))).toContain(
      "annulée"
    );
  });

  it("valide une saisie de tâche et refuse une fin antérieure au début", () => {
    const valide = {
      titre: "Coulage des semelles",
      description: null,
      priorite: "HAUTE" as const,
      dateDebut: "2026-10-21",
      dateFin: "2026-10-28",
      assigneA: null,
    };
    expect(raisonRefusSaisieTache(valide)).toBeNull();

    expect(
      erreursSaisieTache({ ...valide, dateFin: "2026-10-20" }).dateFin
    ).toContain("précéder");
    expect(
      erreursSaisieTache({ ...valide, titre: "   " }).titre
    ).toContain("requis");
  });

  it("compte les retards et le taux d’achèvement", () => {
    const taches = [
      tache({ statut: "TERMINEE", dateFin: "2026-10-10" }),
      tache({
        id: ID.autreTache,
        statut: "EN_COURS",
        dateFin: "2026-10-10",
      }),
      tache({
        id: "22222222-2222-4222-8222-222222222223",
        statut: "ANNULEE",
        dateFin: "2026-10-10",
      }),
    ];

    expect(tachesEnRetard(taches, "2026-10-20")).toBe(1);
    expect(tauxCompletionTaches(taches)).toBe(50);
    expect(tauxCompletionTaches([])).toBe(0);
  });
});

describe("domaine chantiers — journal et dépenses", () => {
  it("additionne les dépenses", () => {
    expect(
      totalDepenses([depense(), depense({ montantFcfa: 50_000 })])
    ).toBe(500_000);
  });

  it("refuse une dépense sans montant positif ou avec un justificatif non HTTPS", () => {
    const valide = {
      libelle: "Ciment 50 kg",
      montantFcfa: 450_000,
      categorie: "MATERIAUX" as const,
      dateDepense: "2026-10-20",
      justificatifUrl: null,
    };
    expect(erreursSaisieDepense(valide)).toEqual({});

    expect(erreursSaisieDepense({ ...valide, montantFcfa: 0 }).montantFcfa).toBeDefined();
    expect(
      erreursSaisieDepense({
        ...valide,
        justificatifUrl: "http://exemple.test/recu.pdf",
      }).justificatifUrl
    ).toContain("HTTPS");
  });

  it("n’accepte qu’un justificatif HTTPS", () => {
    expect(urlJustificatifValide("https://structura.example/recu.pdf")).toBe(true);
    expect(urlJustificatifValide("http://structura.example/recu.pdf")).toBe(false);
    expect(urlJustificatifValide("javascript:alert(1)")).toBe(false);
  });
});

describe("domaine chantiers — filtres et tri", () => {
  const chantiers = [
    chantier({ reference: "CH-2026-001", phase: "FONDATIONS" }),
    chantier({
      id: ID.autreChantier,
      reference: "CH-2026-002",
      clientNom: "SARL Construction",
      clientEmail: null,
      titre: "Duplex jumelé — Bastos",
      phase: "LIVRAISON",
      pourcentageAvancement: 100,
      dateFinReelle: "2026-10-15",
      misAJourLe: "2026-10-22T08:00:00.000Z",
    }),
  ];

  it("filtre sans tenir compte des accents ni de la casse", () => {
    expect(
      filtrerChantiers(chantiers, { recherche: "bastos", phase: null })
    ).toHaveLength(1);
    expect(
      filtrerChantiers(chantiers, { recherche: "sarl", phase: null })
    ).toHaveLength(1);
  });

  it("combine recherche et phase", () => {
    expect(
      filtrerChantiers(chantiers, { recherche: "duplex", phase: "LIVRAISON" })
    ).toHaveLength(1);
    expect(
      filtrerChantiers(chantiers, { recherche: "duplex", phase: "ETUDE" })
    ).toHaveLength(0);
  });

  it("met les chantiers livrés en fin de liste", () => {
    expect(trierChantiers(chantiers)[0]!.reference).toBe("CH-2026-001");
  });

  it("trie les tâches par ordre puis échéance", () => {
    const ordonnees = trierTaches([
      tache({ id: ID.autreTache, ordre: 2 }),
      tache({ ordre: 1, dateFin: "2026-11-01" }),
    ]);
    expect(ordonnees[0]!.ordre).toBe(1);
  });
});

import { describe, expect, it, vi } from "vitest";

import {
  APPROVISIONNEMENTS_DEMO,
  CHANTIERS_DEMO,
  DEPENSES_CHANTIERS_DEMO,
  DOCUMENTS_DEMO,
  EQUIPES_DEMO,
  INCIDENTS_HSE_DEMO,
  JOURNAL_CHANTIERS_DEMO,
  RAPPORTS_DEMO,
  TACHES_DEMO,
} from "@/fixtures/chantiers";

import { ChantiersEnMemoire } from "../chantiers-en-memoire";

import type {
  Chantier,
  DemandeAppro,
  DepenseChantier,
  DocumentChantier,
  EntreeJournal,
  EquipeChantier,
  IncidentHSE,
  RapportJournalier,
  Tache,
} from "@/schemas/chantier";

const ACTEUR = "Samuel Talla";

function source(overrides: {
  chantiers?: readonly Chantier[];
  taches?: readonly Tache[];
  journal?: readonly EntreeJournal[];
  depenses?: readonly DepenseChantier[];
  equipes?: readonly EquipeChantier[];
  rapports?: readonly RapportJournalier[];
  approvisionnements?: readonly DemandeAppro[];
  incidents?: readonly IncidentHSE[];
  documents?: readonly DocumentChantier[];
} = {}) {
  return {
    chantiers: CHANTIERS_DEMO,
    taches: TACHES_DEMO,
    journal: JOURNAL_CHANTIERS_DEMO,
    depenses: DEPENSES_CHANTIERS_DEMO,
    equipes: EQUIPES_DEMO,
    rapports: RAPPORTS_DEMO,
    approvisionnements: APPROVISIONNEMENTS_DEMO,
    incidents: INCIDENTS_HSE_DEMO,
    documents: DOCUMENTS_DEMO,
    ...overrides,
  };
}

function magasin(overrides = {}): ChantiersEnMemoire {
  return new ChantiersEnMemoire(source(overrides), { acteur: ACTEUR });
}

function chantier(reference: string): Chantier {
  const trouve = CHANTIERS_DEMO.find((candidat) => candidat.reference === reference);
  if (!trouve) {
    throw new Error(`Chantier absent : ${reference}`);
  }
  return trouve;
}

function tache(titre: string): Tache {
  const trouvee = TACHES_DEMO.find((candidat) => candidat.titre === titre);
  if (!trouvee) {
    throw new Error(`Tâche absente : ${titre}`);
  }
  return trouvee;
}

const TACHE_CH1 = tache("Coulage des semelles");

describe("Magasin des chantiers", () => {
  it("liste les chantiers dans l’ordre des phases, livrés en dernier", async () => {
    const chantiers = await magasin().listerChantiers();

    expect(chantiers).toHaveLength(5);
    expect(chantiers[0]!.reference).toBe("CH-2026-005");
    expect(chantiers.at(-1)!.reference).toBe("CH-2026-004");
  });

  it("compose le dossier complet d’un chantier", async () => {
    const dossier = await magasin().obtenirDossier(chantier("CH-2026-001").id);

    expect(dossier.taches).toHaveLength(4);
    expect(dossier.journal).toHaveLength(2);
    expect(dossier.depenses).toHaveLength(3);
    expect(dossier.equipes).toHaveLength(2);
    expect(dossier.rapports).toHaveLength(2);
    expect(dossier.approvisionnements).toHaveLength(2);
    expect(dossier.incidents).toHaveLength(1);
    expect(dossier.documents).toHaveLength(2);
  });

  it("refuse un enfant orphelin", () => {
    const orpheline: Tache = {
      ...TACHE_CH1,
      chantierId: "c0a1b2c3-9999-4d5e-8f90-000000000099",
    };

    expect(() => magasin({ taches: [orpheline] })).toThrow(/orphelin/i);
  });

  it("refuse deux références de chantier identiques", () => {
    const doublon: Chantier = {
      ...CHANTIERS_DEMO[1]!,
      reference: CHANTIERS_DEMO[0]!.reference,
    };

    expect(() => magasin({ chantiers: [CHANTIERS_DEMO[0]!, doublon] })).toThrow(
      /dupliquée/i
    );
  });

  it("refuse deux tâches au même rang sur un chantier", () => {
    const doublon: Tache = {
      ...TACHE_CH1,
      id: "d1b2c3d4-9999-4e5f-9a01-000000000099",
      titre: "Autre tâche",
      ordre: TACHE_CH1.ordre,
    };

    expect(() => magasin({ taches: [TACHE_CH1, doublon] })).toThrow(
      /Ordre de tâche dupliqué/i
    );
  });

  it("avance d’une phase et relève l’avancement au minimum", async () => {
    const dossier = await magasin().avancerPhase(chantier("CH-2026-001").id);

    expect(dossier.chantier.phase).toBe("ELEVATION");
    expect(dossier.chantier.pourcentageAvancement).toBe(25);
    expect(dossier.journal[0]).toMatchObject({
      titre: "Phase du chantier",
      publiePar: ACTEUR,
    });
    expect(dossier.journal[0]!.contenu).toContain("ELEVATION");
  });

  it("date la livraison et fige l’avancement à 100 %", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-01T10:00:00.000Z"));
    try {
      const dossier = await magasin().avancerPhase(chantier("CH-2026-003").id);

      expect(dossier.chantier.phase).toBe("LIVRAISON");
      expect(dossier.chantier.pourcentageAvancement).toBe(100);
      expect(dossier.chantier.dateFinReelle).toBe("2026-11-01");
    } finally {
      vi.useRealTimers();
    }
  });

  it("refuse d’avancer un chantier déjà livré", async () => {
    await expect(
      magasin().avancerPhase(chantier("CH-2026-004").id)
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("recule d’une phase et ramène l’avancement au maximum précédent", async () => {
    const dossier = await magasin().reculerPhase(chantier("CH-2026-002").id);

    expect(dossier.chantier.phase).toBe("FONDATIONS");
    expect(dossier.chantier.pourcentageAvancement).toBe(25);
    expect(dossier.journal[0]!.titre).toBe("Correction de phase");
  });

  it("refuse de reculer depuis la première phase ou depuis une livraison", async () => {
    await expect(
      magasin().reculerPhase(chantier("CH-2026-005").id)
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      magasin().reculerPhase(chantier("CH-2026-004").id)
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("met à jour l’avancement dans les bornes de la phase", async () => {
    const dossier = await magasin().mettreAJourAvancement(
      chantier("CH-2026-001").id,
      { pourcentage: 22 }
    );

    expect(dossier.chantier.pourcentageAvancement).toBe(22);
    expect(dossier.journal[0]!.titre).toBe("Avancement du chantier");
    expect(dossier.journal[0]!.contenu).toContain("18 % à 22 %");
  });

  it("refuse un avancement hors phase ou sur un chantier livré", async () => {
    await expect(
      magasin().mettreAJourAvancement(chantier("CH-2026-001").id, {
        pourcentage: 40,
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      magasin().mettreAJourAvancement(chantier("CH-2026-004").id, {
        pourcentage: 100,
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("crée une tâche en À faire, à la fin de l’ordre", async () => {
    const creee = await magasin().creerTache(chantier("CH-2026-001").id, {
      titre: "Contrôle des aciers",
      description: null,
      priorite: "NORMALE",
      dateDebut: "2026-10-25",
      dateFin: "2026-11-02",
      assigneA: "Bureau de contrôle",
    });

    expect(creee.statut).toBe("A_FAIRE");
    expect(creee.ordre).toBe(5);
    expect(creee.titre).toBe("Contrôle des aciers");
  });

  it("refuse un statut glissé dans la création de tâche", async () => {
    await expect(
      magasin().creerTache(chantier("CH-2026-001").id, {
        titre: "Tâche forgée",
        description: null,
        priorite: "NORMALE",
        dateDebut: null,
        dateFin: null,
        assigneA: null,
        statut: "TERMINEE",
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("modifie une tâche ouverte sans toucher à son statut", async () => {
    const modifiee = await magasin().modifierTache(
      TACHE_CH1.chantierId,
      TACHE_CH1.id,
      {
        titre: "Coulage des semelles nord",
        description: "Zone nord uniquement.",
        priorite: "CRITIQUE",
        dateDebut: TACHE_CH1.dateDebut,
        dateFin: TACHE_CH1.dateFin,
        assigneA: "Équipe gros œuvre",
      }
    );

    expect(modifiee.titre).toBe("Coulage des semelles nord");
    expect(modifiee.statut).toBe("EN_COURS");
  });

  it("refuse de modifier une tâche terminale", async () => {
    const terminee = tache("Implantation et fouilles");

    await expect(
      magasin().modifierTache(terminee.chantierId, terminee.id, {
        titre: "Tentative",
        description: null,
        priorite: "NORMALE",
        dateDebut: null,
        dateFin: null,
        assigneA: null,
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("suit une transition de tâche et refuse une transition terminale", async () => {
    const changee = await magasin().changerStatutTache(
      TACHE_CH1.chantierId,
      TACHE_CH1.id,
      "TERMINEE"
    );
    expect(changee.statut).toBe("TERMINEE");

    await expect(
      magasin().changerStatutTache(TACHE_CH1.chantierId, TACHE_CH1.id, "EN_COURS")
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    const terminee = tache("Implantation et fouilles");
    await expect(
      magasin().changerStatutTache(
        terminee.chantierId,
        terminee.id,
        "EN_COURS"
      )
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("ajoute une entrée de journal signée par l’acteur", async () => {
    const dossier = await magasin().ajouterEntreeJournal(
      chantier("CH-2026-001").id,
      {
        titre: "Visite de contrôle",
        contenu: "Contrôle du ferraillage effectué avec le bureau d’études.",
      }
    );

    expect(dossier.journal[0]).toMatchObject({
      titre: "Visite de contrôle",
      publiePar: ACTEUR,
    });
  });

  it("ajoute une dépense et fait progresser le total", async () => {
    const avant = await magasin().obtenirDossier(chantier("CH-2026-001").id);
    const totalAvant = avant.depenses.reduce(
      (total, depense) => total + depense.montantFcfa,
      0
    );

    const dossier = await magasin().ajouterDepense(chantier("CH-2026-001").id, {
      libelle: "Location grue",
      montantFcfa: 300_000,
      categorie: "LOCATION",
      dateDepense: "2026-10-22",
      justificatifUrl: "https://structura.example/justificatifs/grue.pdf",
    });

    const totalApres = dossier.depenses.reduce(
      (total, depense) => total + depense.montantFcfa,
      0
    );
    expect(dossier.depenses[0]!.libelle).toBe("Location grue");
    expect(totalApres).toBe(totalAvant + 300_000);
  });

  it("refuse une dépense sans justificatif HTTPS", async () => {
    await expect(
      magasin().ajouterDepense(chantier("CH-2026-001").id, {
        libelle: "Location grue",
        montantFcfa: 300_000,
        categorie: "LOCATION",
        dateDepense: "2026-10-22",
        justificatifUrl: "http://exemple.test/grue.pdf",
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("refuse un identifiant inconnu ou mal formé", async () => {
    await expect(magasin().obtenirDossier("pas-un-uuid")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(
      magasin().obtenirDossier("c0a1b2c3-9999-4d5e-8f90-000000000099")
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("ne laisse pas l’appelant muter la source", async () => {
    const depot = magasin();
    const dossier = await depot.obtenirDossier(chantier("CH-2026-001").id);
    dossier.chantier.titre = "Titre forgé";
    dossier.taches[0]!.titre = "Tâche forgée";

    const relu = await depot.obtenirDossier(chantier("CH-2026-001").id);
    expect(relu.chantier.titre).toBe("Villa R+1 — Biyem-Assi");
    expect(relu.taches[0]!.titre).toBe("Implantation et fouilles");
  });
});

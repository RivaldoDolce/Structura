import { describe, expect, it } from "vitest";

import {
  CHAMPS_SAISIE_DEVIS,
  LIBELLES_STATUTS_DEVIS,
  LONGUEUR_CLIENT_NOM_DEVIS_MAX,
  LONGUEUR_HISTORIQUE_DEVIS_MAX,
  LONGUEUR_NOTES_DEVIS_MAX,
  MONTANT_DEVIS_MAX,
  STATUTS_DEVIS,
  TRANSITIONS_DEVIS,
  ajouterLigneHistorique,
  erreursSaisieDevis,
  filtrerDevis,
  raisonRefusModificationDevis,
  raisonRefusReferenceDevis,
  raisonRefusTransitionDevis,
  referenceDepuisClient,
  transitionDevisAutorisee,
  trierDevis,
} from "../devis";

import type { Devis } from "@/schemas/devis";

function devisValide(overrides: Partial<Devis> = {}): Devis {
  return {
    id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0d01",
    reference: "DV-2026-001",
    leadId: null,
    clientNom: "M. Diaw Bâtiment",
    clientEmail: "diaw@exemple.sn",
    clientTelephone: "+221 77 123 45 67",
    montantEstime: 15_000_000,
    montantFinal: null,
    statut: "RECU",
    expiration: "2026-11-30",
    pdf: null,
    notes: "Devis pour villa R+1",
    historique: null,
    creeLe: "2026-10-12T08:00:00.000Z",
    misAJourLe: "2026-10-20T09:00:00.000Z",
    ...overrides,
  };
}

describe("Identité technique du devis", () => {
  it("propose une référence depuis le nom du client", () => {
    expect(referenceDepuisClient("M. Diaw Bâtiment")).toBe("M-DIAW-BATIMENT");
  });

  it("refuse une référence mal formée et explique pourquoi", () => {
    expect(raisonRefusReferenceDevis("dv-2026-001")).toMatch(/référence/i);
    expect(raisonRefusReferenceDevis("DV_2026")).toMatch(/référence/i);
    expect(raisonRefusReferenceDevis("DV-2026-001")).toBeNull();
  });
});

describe("Statuts et transitions du devis", () => {
  it("reste la liste fermée du cahier §25, avec un libellé chacun", () => {
    expect(STATUTS_DEVIS).toEqual([
      "RECU",
      "QUALIFIE",
      "EN_COURS",
      "ACCEPTE",
      "REFUSE",
      "EXPIRE",
    ]);
    for (const statut of STATUTS_DEVIS) {
      expect(LIBELLES_STATUTS_DEVIS[statut].length).toBeGreaterThan(0);
    }
  });

  it("suit le parcours réception → qualification → travail → acceptation", () => {
    expect(transitionDevisAutorisee("RECU", "QUALIFIE")).toBe(true);
    expect(transitionDevisAutorisee("QUALIFIE", "EN_COURS")).toBe(true);
    expect(transitionDevisAutorisee("EN_COURS", "ACCEPTE")).toBe(true);
    expect(transitionDevisAutorisee("QUALIFIE", "RECU")).toBe(true);
  });

  it("ferme les statuts terminaux", () => {
    expect(TRANSITIONS_DEVIS.ACCEPTE).toEqual([]);
    expect(TRANSITIONS_DEVIS.REFUSE).toEqual([]);
    expect(TRANSITIONS_DEVIS.EXPIRE).toEqual([]);
    expect(raisonRefusTransitionDevis("ACCEPTE", "EN_COURS")).toMatch(/accepté/i);
    expect(raisonRefusTransitionDevis("REFUSE", "QUALIFIE")).toMatch(/refusé/i);
    expect(raisonRefusTransitionDevis("EXPIRE", "RECU")).toMatch(/expiré/i);
  });

  it("explique une transition impossible sans jargon", () => {
    expect(raisonRefusTransitionDevis("RECU", "ACCEPTE")).toMatch(
      /Transition impossible/
    );
  });

  it("interdit la modification d'un devis clos, et seulement de ceux-là", () => {
    expect(raisonRefusModificationDevis({ statut: "ACCEPTE" })).toMatch(/accepté/i);
    expect(raisonRefusModificationDevis({ statut: "REFUSE" })).toMatch(/refusé/i);
    expect(raisonRefusModificationDevis({ statut: "EXPIRE" })).toMatch(/expiré/i);
    expect(raisonRefusModificationDevis({ statut: "EN_COURS" })).toBeNull();
  });
});

describe("Erreurs de saisie, champ par champ", () => {
  const saisie = {
    leadId: null,
    clientNom: "M. Diaw Bâtiment",
    clientEmail: "diaw@exemple.sn",
    clientTelephone: "+221 77 123 45 67",
    montantEstime: 15_000_000,
    montantFinal: null,
    expiration: "2026-11-30",
    pdf: null,
    notes: "Villa R+1",
    historique: null,
  } as const;

  it("accepte une saisie complète", () => {
    expect(erreursSaisieDevis(saisie)).toEqual({});
  });

  it("exige un nom de client et un montant estimé valide", () => {
    expect(erreursSaisieDevis({ ...saisie, clientNom: "  " }).clientNom).toBeDefined();
    expect(
      erreursSaisieDevis({ ...saisie, montantEstime: -1 }).montantEstime
    ).toBeDefined();
    expect(
      erreursSaisieDevis({ ...saisie, montantEstime: MONTANT_DEVIS_MAX + 1 })
        .montantEstime
    ).toBeDefined();
  });

  it("refuse un email, un téléphone et une date d'expiration invalides", () => {
    expect(erreursSaisieDevis({ ...saisie, clientEmail: "invalide" }).clientEmail).toBeDefined();
    expect(
      erreursSaisieDevis({ ...saisie, clientTelephone: "abc" }).clientTelephone
    ).toBeDefined();
    expect(
      erreursSaisieDevis({ ...saisie, expiration: "2026-13-40" }).expiration
    ).toBeDefined();
  });

  it("borne le nom, les notes et l'historique", () => {
    expect(
      erreursSaisieDevis({
        ...saisie,
        clientNom: "A".repeat(LONGUEUR_CLIENT_NOM_DEVIS_MAX + 1),
      }).clientNom
    ).toBeDefined();
    expect(
      erreursSaisieDevis({
        ...saisie,
        notes: "A".repeat(LONGUEUR_NOTES_DEVIS_MAX + 1),
      }).notes
    ).toBeDefined();
    expect(
      erreursSaisieDevis({
        ...saisie,
        historique: "A".repeat(LONGUEUR_HISTORIQUE_DEVIS_MAX + 1),
      }).historique
    ).toBeDefined();
  });

  it("déclare les champs dans l'ordre de lecture du formulaire", () => {
    expect(CHAMPS_SAISIE_DEVIS[0]).toBe("leadId");
    expect(CHAMPS_SAISIE_DEVIS).not.toContain("reference");
    expect(CHAMPS_SAISIE_DEVIS).not.toContain("statut");
  });
});

describe("Historique du devis", () => {
  it("ajoute une ligne horodatée sans dépasser la borne", () => {
    const premier = ajouterLigneHistorique(null, "Devis reçu");
    expect(premier).toBe("Devis reçu");

    const second = ajouterLigneHistorique(premier, "Devis qualifié");
    expect(second).toBe("Devis reçu\nDevis qualifié");
  });

  it("conserve les lignes les plus récentes quand la borne est atteinte", () => {
    const long = "A".repeat(LONGUEUR_HISTORIQUE_DEVIS_MAX - 10);
    const resultat = ajouterLigneHistorique(long, "Ligne récente");

    expect(resultat.length).toBeLessThanOrEqual(LONGUEUR_HISTORIQUE_DEVIS_MAX);
    expect(resultat.endsWith("Ligne récente")).toBe(true);
    expect(resultat.startsWith("A")).toBe(false);
  });
});

describe("Filtres et tri des devis", () => {
  const devis = [
    devisValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0d01",
      reference: "DV-2026-001",
      clientNom: "M. Diaw Bâtiment",
      clientEmail: "diaw@exemple.sn",
      statut: "RECU",
      misAJourLe: "2026-10-20T09:00:00.000Z",
    }),
    devisValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0d02",
      reference: "DV-2026-002",
      clientNom: "SARL Construction",
      clientEmail: "contact@sarl.sn",
      statut: "EN_COURS",
      misAJourLe: "2026-10-22T09:00:00.000Z",
    }),
    devisValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0d03",
      reference: "DV-2026-003",
      clientNom: "Entreprise BTP",
      clientEmail: null,
      statut: "ACCEPTE",
      montantFinal: 8_000_000,
      misAJourLe: "2026-10-18T09:00:00.000Z",
    }),
  ];

  it("recherche sans accents dans la référence, le client et l'email", () => {
    expect(filtrerDevis(devis, { recherche: "diaw", statut: null })).toHaveLength(1);
    expect(filtrerDevis(devis, { recherche: "SARL", statut: null })).toHaveLength(1);
    expect(filtrerDevis(devis, { recherche: "inconnu", statut: null })).toHaveLength(0);
  });

  it("filtre par statut", () => {
    expect(filtrerDevis(devis, { recherche: "", statut: "EN_COURS" })).toHaveLength(1);
    expect(filtrerDevis(devis, { recherche: "", statut: "REFUSE" })).toHaveLength(0);
  });

  it("trie par dernière modification, puis nom du client", () => {
    expect(trierDevis(devis).map((fiche) => fiche.reference)).toEqual([
      "DV-2026-002",
      "DV-2026-001",
      "DV-2026-003",
    ]);
  });
});

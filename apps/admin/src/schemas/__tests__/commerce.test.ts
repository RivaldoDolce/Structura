import { describe, expect, it } from "vitest";

import {
  schemaCommande,
  schemaPaiement,
  schemaSaisieMotif,
} from "../commerce";

import type { Commande, Paiement } from "../commerce";

const ID = {
  commande: "11111111-1111-4111-8111-111111111111",
  paiement: "22222222-2222-4222-8222-222222222221",
} as const;

function commande(overrides: Partial<Commande> = {}): Commande {
  return {
    id: ID.commande,
    reference: "CMD-2026-001",
    clientNom: "M. Diaw Bâtiment",
    clientEmail: "diaw@exemple.sn",
    type: "PLAN",
    referenceArticle: "PR-2026-014",
    montantTotalFcfa: 350_000,
    montantPayeFcfa: 0,
    statut: "EN_ATTENTE",
    factureNumero: null,
    factureUrl: null,
    notes: null,
    audit: [],
    creeLe: "2026-10-20T08:00:00.000Z",
    misAJourLe: "2026-10-20T08:00:00.000Z",
    ...overrides,
  };
}

function paiement(overrides: Partial<Paiement> = {}): Paiement {
  return {
    id: ID.paiement,
    commandeId: ID.commande,
    commandeReference: "CMD-2026-001",
    clientNom: "M. Diaw Bâtiment",
    referenceCinetpay: "CINET-2026-001",
    montantFcfa: 350_000,
    moyen: "MTN_MOMO",
    statut: "EN_ATTENTE",
    preuveUrl: null,
    recuLe: "2026-10-20T08:00:00.000Z",
    ...overrides,
  };
}

describe("schéma commande", () => {
  it("accepte une commande en attente cohérente", () => {
    expect(schemaCommande.parse(commande()).statut).toBe("EN_ATTENTE");
  });

  it("accepte une commande soldée et livrée", () => {
    expect(
      schemaCommande.parse(
        commande({
          statut: "LIVRE",
          montantPayeFcfa: 350_000,
          factureNumero: "FAC-2026-001",
          factureUrl: "https://structura.example/factures/FAC-2026-001.pdf",
        })
      ).statut
    ).toBe("LIVRE");
  });

  it("refuse une commande payée qui n’est pas soldée", () => {
    const resultat = schemaCommande.safeParse(
      commande({ statut: "PAYE", montantPayeFcfa: 300_000 })
    );
    expect(resultat.success).toBe(false);
    if (!resultat.success) {
      expect(resultat.error.issues[0]?.message).toContain("soldée");
    }
  });

  it("refuse une commande annulée qui conserve un encaissement", () => {
    expect(
      schemaCommande.safeParse(
        commande({ statut: "ANNULE", montantPayeFcfa: 10_000 })
      ).success
    ).toBe(false);
  });

  it("refuse une commande en attente déjà entièrement encaissée", () => {
    expect(
      schemaCommande.safeParse(
        commande({ statut: "EN_ATTENTE", montantPayeFcfa: 350_000 })
      ).success
    ).toBe(false);
  });

  it("refuse un paiement supérieur au total", () => {
    expect(
      schemaCommande.safeParse(
        commande({ montantPayeFcfa: 400_000 })
      ).success
    ).toBe(false);
  });

  it("exige la référence d’article pour un plan ou un meuble", () => {
    expect(
      schemaCommande.safeParse(
        commande({ referenceArticle: null })
      ).success
    ).toBe(false);
  });

  it("accepte un acompte chantier sans référence d’article", () => {
    expect(
      schemaCommande.safeParse(
        commande({ type: "ACCOMPTE_CHANTIER", referenceArticle: null })
      ).success
    ).toBe(true);
  });

  it("refuse une URL de facture non HTTPS", () => {
    expect(
      schemaCommande.safeParse(
        commande({ factureUrl: "http://exemple.test/facture.pdf" })
      ).success
    ).toBe(false);
    expect(
      schemaCommande.safeParse(
        commande({ factureUrl: "javascript:alert(1)" })
      ).success
    ).toBe(false);
  });

  it("refuse un champ inconnu", () => {
    expect(
      schemaCommande.safeParse({ ...commande(), montantManuel: 1 }).success
    ).toBe(false);
  });
});

describe("schéma paiement", () => {
  it("accepte un paiement en attente avec référence provisoire", () => {
    expect(schemaPaiement.parse(paiement()).statut).toBe("EN_ATTENTE");
  });

  it("accepte un paiement encaissé avec preuve HTTPS", () => {
    expect(
      schemaPaiement.parse(
        paiement({
          statut: "SUCCES",
          preuveUrl: "https://cinetpay.example/preuve/123",
        })
      ).statut
    ).toBe("SUCCES");
  });

  it("refuse un succès sans référence CinetPay", () => {
    const resultat = schemaPaiement.safeParse(
      paiement({ statut: "SUCCES", referenceCinetpay: null })
    );
    expect(resultat.success).toBe(false);
    if (!resultat.success) {
      expect(resultat.error.issues[0]?.message).toContain("CinetPay");
    }
  });

  it("refuse un montant nul ou négatif", () => {
    expect(schemaPaiement.safeParse(paiement({ montantFcfa: 0 })).success).toBe(false);
    expect(schemaPaiement.safeParse(paiement({ montantFcfa: -1 })).success).toBe(false);
  });

  it("refuse un champ inconnu", () => {
    expect(
      schemaPaiement.safeParse({ ...paiement(), montantModifie: 1 }).success
    ).toBe(false);
  });
});

describe("saisie de motif", () => {
  it("exige un motif réel", () => {
    expect(schemaSaisieMotif.safeParse({ motif: "ok" }).success).toBe(false);
    expect(
      schemaSaisieMotif.parse({ motif: "Vérifié avec le prestataire" }).motif
    ).toBe("Vérifié avec le prestataire");
  });

  it("refuse un champ inconnu", () => {
    expect(
      schemaSaisieMotif.safeParse({ motif: "Motif valide", statut: "PAYE" }).success
    ).toBe(false);
  });
});

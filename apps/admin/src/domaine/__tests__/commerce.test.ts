import { describe, expect, it } from "vitest";

import {
  LONGUEUR_AUDIT_COMMERCE_MAX,
  ajouterLigneAudit,
  filtrerCommandes,
  filtrerPaiements,
  montantPayeDepuisPaiements,
  montantRembourseDepuisPaiements,
  motifValide,
  raisonRefusEchecPaiement,
  raisonRefusMotif,
  raisonRefusReconciliation,
  raisonRefusRemboursement,
  raisonRefusTransitionCommande,
  raisonRefusTransitionPaiement,
  referenceCommerceValide,
  statutCommandeApresEncaissement,
  transitionCommandeAutorisee,
  transitionPaiementAutorisee,
  trierCommandes,
  trierPaiements,
  urlHttpsValide,
} from "../commerce";

import type { Commande, LigneAuditCommerce, Paiement } from "@/schemas/commerce";

const ID = {
  commande: "11111111-1111-4111-8111-111111111111",
  autreCommande: "11111111-1111-4111-8111-111111111112",
  paiement: "22222222-2222-4222-8222-222222222221",
  autrePaiement: "22222222-2222-4222-8222-222222222222",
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

function ligneAudit(id: string): LigneAuditCommerce {
  return {
    id,
    action: "COMMANDE_PAYEE",
    acteur: "Aïssa Mballa",
    motif: null,
    avant: "EN_ATTENTE",
    apres: "PAYE",
    horodatage: "2026-10-20T08:00:00.000Z",
  };
}

describe("domaine commerce — transitions de commande", () => {
  it("autorise le parcours normal et ferme les états terminaux", () => {
    expect(transitionCommandeAutorisee("EN_ATTENTE", "PAYE")).toBe(true);
    expect(transitionCommandeAutorisee("PAYE", "LIVRE")).toBe(true);
    expect(transitionCommandeAutorisee("LIVRE", "PAYE")).toBe(false);
    expect(transitionCommandeAutorisee("ANNULE", "PAYE")).toBe(false);
    expect(transitionCommandeAutorisee("REMBOURSE", "PAYE")).toBe(false);
  });

  it("refuse de marquer payée une commande non soldée", () => {
    expect(
      raisonRefusTransitionCommande(commande({ montantPayeFcfa: 100_000 }), "PAYE")
    ).toContain("ne couvre pas");
  });

  it("refuse d’annuler une commande déjà encaissée", () => {
    expect(
      raisonRefusTransitionCommande(
        commande({ montantPayeFcfa: 100_000 }),
        "ANNULE"
      )
    ).toContain("remboursez");
  });

  it("refuse de livrer une commande non soldée", () => {
    expect(
      raisonRefusTransitionCommande(
        commande({ statut: "PAYE", montantPayeFcfa: 350_000 }),
        "LIVRE"
      )
    ).toBeNull();
    expect(
      raisonRefusTransitionCommande(
        commande({ statut: "PAYE", montantPayeFcfa: 100_000 }),
        "LIVRE"
      )
    ).toContain("soldée");
  });

  it("renvoie le remboursement vers le paiement, pas vers le statut", () => {
    expect(
      raisonRefusTransitionCommande(
        commande({ statut: "PAYE", montantPayeFcfa: 350_000 }),
        "REMBOURSE"
      )
    ).toContain("paiement");
  });
});

describe("domaine commerce — transitions de paiement", () => {
  it("autorise l’encaissement puis le remboursement, jamais le retour en attente", () => {
    expect(transitionPaiementAutorisee("EN_ATTENTE", "SUCCES")).toBe(true);
    expect(transitionPaiementAutorisee("SUCCES", "REMBOURSE")).toBe(true);
    expect(transitionPaiementAutorisee("SUCCES", "EN_ATTENTE")).toBe(false);
    expect(raisonRefusTransitionPaiement("SUCCES", "EN_ATTENTE")).toContain(
      "remboursez"
    );
  });

  it("ferme un paiement en échec ou remboursé", () => {
    expect(raisonRefusTransitionPaiement("ECHEC", "SUCCES")).toContain("échec");
    expect(raisonRefusTransitionPaiement("REMBOURSE", "SUCCES")).toContain(
      "remboursé"
    );
  });
});

describe("domaine commerce — calculs et réconciliation", () => {
  it("ne compte que les paiements en succès", () => {
    const paiements = [
      paiement({ statut: "SUCCES", montantFcfa: 200_000 }),
      paiement({ statut: "ECHEC", montantFcfa: 100_000 }),
      paiement({ statut: "REMBOURSE", montantFcfa: 50_000 }),
    ];
    expect(montantPayeDepuisPaiements(paiements)).toBe(200_000);
    expect(montantRembourseDepuisPaiements(paiements)).toBe(50_000);
  });

  it("passe une commande en attente à payée seulement quand le total est couvert", () => {
    expect(statutCommandeApresEncaissement(commande(), 349_999)).toBe("EN_ATTENTE");
    expect(statutCommandeApresEncaissement(commande(), 350_000)).toBe("PAYE");
    expect(
      statutCommandeApresEncaissement(
        commande({ statut: "LIVRE", montantPayeFcfa: 350_000 }),
        350_000
      )
    ).toBe("LIVRE");
  });

  it("refuse une réconciliation sans preuve CinetPay", () => {
    const cible = paiement({ referenceCinetpay: null });
    expect(raisonRefusReconciliation(commande(), cible, [cible])).toContain(
      "preuve"
    );
  });

  it("refuse une réconciliation sur un paiement déjà traité", () => {
    const cible = paiement({ statut: "SUCCES" });
    expect(raisonRefusReconciliation(commande(), cible, [cible])).toContain(
      "en attente"
    );
  });

  it("refuse un encaissement qui dépasserait le total", () => {
    const dejaPaye = paiement({
      id: ID.autrePaiement,
      statut: "SUCCES",
      montantFcfa: 300_000,
    });
    const cible = paiement({ montantFcfa: 100_000 });
    expect(
      raisonRefusReconciliation(commande(), cible, [dejaPaye, cible])
    ).toContain("dépasserait");
  });

  it("accepte une réconciliation complète et motivée", () => {
    const cible = paiement();
    expect(raisonRefusReconciliation(commande(), cible, [cible])).toBeNull();
    expect(raisonRefusEchecPaiement(cible)).toBeNull();
  });
});

describe("domaine commerce — remboursement", () => {
  it("accepte le remboursement intégral d’une commande payée", () => {
    const paye = commande({ statut: "PAYE", montantPayeFcfa: 350_000 });
    const cible = paiement({ statut: "SUCCES" });
    expect(raisonRefusRemboursement(paye, cible, [cible])).toBeNull();
  });

  it("refuse un remboursement après livraison", () => {
    const livre = commande({ statut: "LIVRE", montantPayeFcfa: 350_000 });
    const cible = paiement({ statut: "SUCCES" });
    expect(raisonRefusRemboursement(livre, cible, [cible])).toContain("livrée");
  });

  it("refuse un remboursement partiel quand plusieurs paiements ont réussi", () => {
    const paye = commande({ statut: "PAYE", montantPayeFcfa: 350_000 });
    const cible = paiement({ statut: "SUCCES", montantFcfa: 100_000 });
    const autre = paiement({
      id: ID.autrePaiement,
      statut: "SUCCES",
      montantFcfa: 250_000,
    });
    expect(raisonRefusRemboursement(paye, cible, [cible, autre])).toContain(
      "partiel"
    );
  });

  it("refuse un montant remboursé différent du montant encaissé", () => {
    const paye = commande({ statut: "PAYE", montantPayeFcfa: 350_000 });
    const cible = paiement({ statut: "SUCCES", montantFcfa: 300_000 });
    expect(raisonRefusRemboursement(paye, cible, [cible])).toContain(
      "totalité"
    );
  });
});

describe("domaine commerce — filtres et tri", () => {
  const commandes = [
    commande({ reference: "CMD-2026-001", clientNom: "M. Diaw Bâtiment" }),
    commande({
      id: ID.autreCommande,
      reference: "CMD-2026-002",
      clientNom: "SARL Construction",
      clientEmail: null,
      type: "MEUBLE",
      referenceArticle: "MEUBLE-001",
      statut: "PAYE",
      montantPayeFcfa: 350_000,
      misAJourLe: "2026-10-22T08:00:00.000Z",
    }),
  ];

  it("filtre sans tenir compte des accents ni de la casse", () => {
    expect(filtrerCommandes(commandes, { recherche: "diaw", statut: null, type: null }))
      .toHaveLength(1);
    expect(
      filtrerCommandes(commandes, { recherche: "m. diaw", statut: null, type: null })
    ).toHaveLength(1);
  });

  it("combine statut et type", () => {
    expect(
      filtrerCommandes(commandes, {
        recherche: "",
        statut: "PAYE",
        type: "MEUBLE",
      })
    ).toHaveLength(1);
    expect(
      filtrerCommandes(commandes, {
        recherche: "",
        statut: "PAYE",
        type: "PLAN",
      })
    ).toHaveLength(0);
  });

  it("trie par dernière modification, puis par référence", () => {
    expect(trierCommandes(commandes)[0]!.reference).toBe("CMD-2026-002");
  });

  it("filtre les paiements par référence, commande et client", () => {
    const paiements = [
      paiement({ referenceCinetpay: "CINET-A" }),
      paiement({ id: ID.autrePaiement, referenceCinetpay: "CINET-B" }),
    ];
    expect(
      filtrerPaiements(paiements, {
        recherche: "cinet-b",
        statut: null,
        moyen: null,
      })
    ).toHaveLength(1);
    expect(
      filtrerPaiements(paiements, {
        recherche: "diaw",
        statut: null,
        moyen: null,
      })
    ).toHaveLength(2);
  });

  it("trie les paiements du plus récent au plus ancien", () => {
    const ancien = paiement({ recuLe: "2026-10-20T08:00:00.000Z" });
    const recent = paiement({
      id: ID.autrePaiement,
      referenceCinetpay: "CINET-RECENT",
      recuLe: "2026-10-25T08:00:00.000Z",
    });
    expect(trierPaiements([ancien, recent])[0]!.referenceCinetpay).toBe(
      "CINET-RECENT"
    );
  });
});

describe("domaine commerce — motif et audit", () => {
  it("exige un motif réel et borné", () => {
    expect(motifValide("ok")).toBe(false);
    expect(motifValide("  paiement vérifié  ")).toBe(true);
    expect(motifValide("a".repeat(301))).toBe(false);
    expect(raisonRefusMotif("ok")).toContain("au moins");
  });

  it("borne le journal aux dernières lignes", () => {
    let audit: LigneAuditCommerce[] = [];
    for (let index = 0; index < LONGUEUR_AUDIT_COMMERCE_MAX + 5; index += 1) {
      audit = ajouterLigneAudit(
        audit,
        ligneAudit(`33333333-3333-4333-8333-${String(index).padStart(12, "0")}`)
      );
    }
    expect(audit).toHaveLength(LONGUEUR_AUDIT_COMMERCE_MAX);
    expect(audit[0]!.id).toBe("33333333-3333-4333-8333-000000000005");
  });
});

describe("domaine commerce — références et URL", () => {
  it("accepte une référence technique et refuse le reste", () => {
    expect(referenceCommerceValide("CMD-2026-001")).toBe(true);
    expect(referenceCommerceValide("cmd-2026-001")).toBe(false);
    expect(referenceCommerceValide("-CMD")).toBe(false);
  });

  it("n’accepte que des preuves HTTPS", () => {
    expect(urlHttpsValide("https://cinetpay.example/preuve/123")).toBe(true);
    expect(urlHttpsValide("http://cinetpay.example/preuve/123")).toBe(false);
    expect(urlHttpsValide("javascript:alert(1)")).toBe(false);
    expect(urlHttpsValide("data:text/html,<script>")).toBe(false);
  });
});

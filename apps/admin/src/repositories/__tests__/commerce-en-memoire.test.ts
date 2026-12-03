import { describe, expect, it } from "vitest";

import { COMMANDES_DEMO, PAIEMENTS_DEMO } from "@/fixtures/commerce";

import { CommerceEnMemoire } from "../commerce-en-memoire";

import type { Commande, Paiement } from "@/schemas/commerce";

const ACTEUR = "Samuel Talla";

function magasin(
  commandes: readonly Commande[] = COMMANDES_DEMO,
  paiements: readonly Paiement[] = PAIEMENTS_DEMO
): CommerceEnMemoire {
  return new CommerceEnMemoire(commandes, paiements, { acteur: ACTEUR });
}

describe("Magasin commercial", () => {
  it("charge les fixtures cohérentes et trie les commandes", async () => {
    const depot = magasin();
    const commandes = await depot.listerCommandes();

    expect(commandes).toHaveLength(6);
    expect(commandes[0]!.reference).toBe("CMD-2026-006");
    expect(commandes.at(-1)!.reference).toBe("CMD-2026-005");
  });

  it("liste les paiements du plus récent au plus ancien", async () => {
    const paiements = await magasin().listerPaiements();

    expect(paiements).toHaveLength(7);
    expect(paiements[0]!.referenceCinetpay).toBe("CINET-2026-007");
  });

  it("refuse une fixture dont le montant payé ne correspond pas aux succès", () => {
    const incoherente: Commande = {
      ...COMMANDES_DEMO[0]!,
      statut: "EN_ATTENTE",
      montantPayeFcfa: 100_000,
    };

    expect(() => magasin([incoherente], [])).toThrow(/incohérent/i);
  });

  it("refuse un paiement orphelin", () => {
    const orphelin: Paiement = {
      ...PAIEMENTS_DEMO[0]!,
      commandeId: "ad1f2b3c-9999-4a5b-8c9d-000000000099",
    };

    expect(() => magasin([], [orphelin])).toThrow(/orphelin/i);
  });

  it("refuse deux références CinetPay identiques", () => {
    const premiere: Commande = {
      ...COMMANDES_DEMO[0]!,
      montantPayeFcfa: 100_000,
      statut: "EN_ATTENTE",
      audit: [],
    };
    const seconde: Commande = {
      ...premiere,
      id: "ad1f2b3c-9999-4a5b-8c9d-000000000099",
      reference: "CMD-2026-099",
      montantTotalFcfa: 100_000,
      montantPayeFcfa: 100_000,
      statut: "PAYE",
    };
    const paiementPremier: Paiement = {
      ...PAIEMENTS_DEMO[0]!,
      montantFcfa: 100_000,
      commandeId: premiere.id,
      commandeReference: premiere.reference,
    };
    const paiementSecond: Paiement = {
      ...paiementPremier,
      id: "be2f3c4d-9999-4b6c-9d0e-000000000099",
      commandeId: seconde.id,
      commandeReference: seconde.reference,
    };

    expect(() =>
      magasin([premiere, seconde], [paiementPremier, paiementSecond])
    ).toThrow(/dupliquée/i);
  });

  it("réconcilie le paiement en attente et solde la commande", async () => {
    const depot = magasin();
    const pending = PAIEMENTS_DEMO.find(
      (paiement) => paiement.id === "be2f3c4d-0007-4b6c-9d0e-000000000007"
    )!;

    const resultat = await depot.reconcilierPaiement(pending.id, {
      motif: "Vérifié sur le tableau CinetPay.",
    });

    expect(resultat.paiement.statut).toBe("SUCCES");
    expect(resultat.commande.statut).toBe("PAYE");
    expect(resultat.commande.montantPayeFcfa).toBe(275_000);
    expect(resultat.commande.audit.at(-1)).toMatchObject({
      action: "PAIEMENT_RECONCILIE",
      acteur: ACTEUR,
      motif: "Vérifié sur le tableau CinetPay.",
      avant: "EN_ATTENTE",
      apres: "SUCCES",
    });
  });

  it("refuse une transition sans motif exploitable", async () => {
    const pending = PAIEMENTS_DEMO.find(
      (paiement) => paiement.id === "be2f3c4d-0007-4b6c-9d0e-000000000007"
    )!;

    await expect(
      magasin().reconcilierPaiement(pending.id, { motif: "ok" })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("refuse de réconcilier deux fois le même paiement", async () => {
    const depot = magasin();
    const pending = PAIEMENTS_DEMO.find(
      (paiement) => paiement.id === "be2f3c4d-0007-4b6c-9d0e-000000000007"
    )!;
    await depot.reconcilierPaiement(pending.id, {
      motif: "Vérifié sur le tableau CinetPay.",
    });

    await expect(
      depot.reconcilierPaiement(pending.id, {
        motif: "Deuxième vérification.",
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("déclare un échec sans toucher au montant encaissé", async () => {
    const depot = magasin();
    const pending = PAIEMENTS_DEMO.find(
      (paiement) => paiement.id === "be2f3c4d-0003-4b6c-9d0e-000000000003"
    )!;

    const resultat = await depot.declarerPaiementEchoue(pending.id, {
      motif: "Le prestataire signale un rejet définitif.",
    });

    expect(resultat.paiement.statut).toBe("ECHEC");
    expect(resultat.commande.statut).toBe("EN_ATTENTE");
    expect(resultat.commande.montantPayeFcfa).toBe(500_000);
    expect(resultat.commande.audit.at(-1)?.action).toBe("PAIEMENT_ECHOUE");
  });

  it("livre une commande payée et trace la décision", async () => {
    const depot = magasin();
    const payee = COMMANDES_DEMO.find(
      (commande) => commande.reference === "CMD-2026-001"
    )!;

    const livree = await depot.livrer(payee.id);

    expect(livree.statut).toBe("LIVRE");
    expect(livree.audit.at(-1)).toMatchObject({
      action: "COMMANDE_LIVREE",
      avant: "PAYE",
      apres: "LIVRE",
    });
  });

  it("refuse de livrer une commande non soldée", async () => {
    const partielle = COMMANDES_DEMO.find(
      (commande) => commande.reference === "CMD-2026-002"
    )!;

    await expect(magasin().livrer(partielle.id)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("annule une commande non encaissée, avec motif", async () => {
    const depot = magasin();
    const enAttente = COMMANDES_DEMO.find(
      (commande) => commande.reference === "CMD-2026-006"
    )!;

    const annulee = await depot.annuler(enAttente.id, {
      motif: "Le client demande l’annulation avant paiement.",
    });

    expect(annulee.statut).toBe("ANNULE");
    expect(annulee.audit.at(-1)).toMatchObject({
      action: "COMMANDE_ANNULEE",
      motif: "Le client demande l’annulation avant paiement.",
    });
  });

  it("refuse d’annuler une commande déjà encaissée", async () => {
    const partielle = COMMANDES_DEMO.find(
      (commande) => commande.reference === "CMD-2026-002"
    )!;

    await expect(
      magasin().annuler(partielle.id, {
        motif: "Annulation demandée par le client.",
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("rembourse intégralement une commande payée", async () => {
    const depot = magasin();
    const payee = COMMANDES_DEMO.find(
      (commande) => commande.reference === "CMD-2026-001"
    )!;
    const paiement = PAIEMENTS_DEMO.find(
      (candidat) => candidat.commandeId === payee.id
    )!;

    const resultat = await depot.rembourserPaiement(paiement.id, {
      motif: "Remboursement demandé avant livraison du dossier.",
    });

    expect(resultat.paiement.statut).toBe("REMBOURSE");
    expect(resultat.commande.statut).toBe("REMBOURSE");
    expect(resultat.commande.montantPayeFcfa).toBe(0);
    expect(resultat.commande.audit.at(-1)).toMatchObject({
      action: "PAIEMENT_REMBOURSE",
      acteur: ACTEUR,
      motif: "Remboursement demandé avant livraison du dossier.",
      avant: "SUCCES",
      apres: "REMBOURSE",
    });
  });

  it("refuse un remboursement après livraison", async () => {
    const livree = COMMANDES_DEMO.find(
      (commande) => commande.reference === "CMD-2026-004"
    )!;
    const paiement = PAIEMENTS_DEMO.find(
      (candidat) => candidat.commandeId === livree.id
    )!;

    await expect(
      magasin().rembourserPaiement(paiement.id, {
        motif: "Le client conteste la livraison.",
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("refuse un remboursement sur une commande non payée", async () => {
    const partielle = COMMANDES_DEMO.find(
      (commande) => commande.reference === "CMD-2026-002"
    )!;
    const paiement = PAIEMENTS_DEMO.find(
      (candidat) =>
        candidat.commandeId === partielle.id && candidat.statut === "SUCCES"
    )!;

    await expect(
      magasin().rembourserPaiement(paiement.id, {
        motif: "Le client annule son acompte.",
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("refuse un identifiant inconnu ou mal formé", async () => {
    const depot = magasin();

    await expect(depot.livrer("pas-un-uuid")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(
      depot.livrer("ad1f2b3c-9999-4a5b-8c9d-000000000099")
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("ne laisse pas l’appelant muter la source", async () => {
    const depot = magasin();
    const commandes = await depot.listerCommandes();
    commandes[0]!.statut = "REMBOURSE";

    expect((await depot.listerCommandes())[0]!.statut).toBe("EN_ATTENTE");
  });
});

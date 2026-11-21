import { describe, expect, it } from "vitest";

import { DEVIS_DEMO } from "@/fixtures/devis";
import { trierDevis } from "@/domaine/devis";
import { schemaSaisieDevis } from "@/schemas/devis";

import { MockAdminRepository } from "../mock-admin-repository";

import type { SaisieCreationDevis } from "@/schemas/devis";

/**
 * Le module Devis à travers le contrat du dépôt.
 *
 * Les écrans ne connaissent que ces méthodes : elles doivent porter les mêmes
 * règles que le magasin — validation, unicité, machine à états, montant final
 * à l'acceptation — sans que le dépôt les réécrive.
 */
function saisie(partiel: Partial<SaisieCreationDevis> = {}): SaisieCreationDevis {
  return {
    reference: "DV-TEST-CONTRAT",
    leadId: null,
    clientNom: "Client de test",
    clientEmail: "client@exemple.sn",
    clientTelephone: "+221 77 000 00 00",
    montantEstime: 2_500_000,
    montantFinal: null,
    expiration: "2026-12-31",
    pdf: null,
    notes: "Devis de test",
    historique: null,
    ...partiel,
  };
}

function editionDepuis(): ReturnType<typeof schemaSaisieDevis.parse> {
  const { reference: _reference, ...champs } = saisie();
  void _reference;
  return schemaSaisieDevis.parse(champs);
}

describe("MockAdminRepository — devis", () => {
  it("liste les six devis dans l'ordre de travail", async () => {
    const devis = await new MockAdminRepository().listDevis();

    expect(devis).toHaveLength(DEVIS_DEMO.length);
    expect(devis.map((fiche) => fiche.reference)).toEqual(
      trierDevis([...DEVIS_DEMO]).map((fiche) => fiche.reference)
    );
  });

  it("expose une copie : retoucher le résultat ne corrompt pas la source", async () => {
    const depot = new MockAdminRepository();
    const premiere = (await depot.listDevis())[0]!;
    premiere.clientNom = "Corruption interdite";

    const relue = (await depot.listDevis())[0]!;
    expect(relue.clientNom).not.toBe("Corruption interdite");
  });

  it("crée un devis reçu et refuse une référence déjà prise", async () => {
    const depot = new MockAdminRepository();
    const cree = await depot.createDevis(saisie());

    expect(cree.statut).toBe("RECU");
    expect(cree.montantFinal).toBeNull();

    await expect(depot.createDevis(saisie())).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("modifie un devis ouvert puis le refuse", async () => {
    const depot = new MockAdminRepository();
    const cree = await depot.createDevis(saisie());

    const modifie = await depot.updateDevis(
      cree.id,
      schemaSaisieDevis.parse({
        ...editionDepuis(),
        clientNom: "Client corrigé",
        montantFinal: 2_300_000,
      })
    );
    expect(modifie.clientNom).toBe("Client corrigé");

    const refuse = await depot.refuserDevis(cree.id);
    expect(refuse.statut).toBe("REFUSE");
    await expect(
      depot.updateDevis(cree.id, editionDepuis())
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("suit le parcours jusqu'à l'acceptation et fixe le montant final", async () => {
    const depot = new MockAdminRepository();
    const cree = await depot.createDevis(saisie());

    await depot.qualifierDevis(cree.id);
    await depot.commencerDevis(cree.id);
    const accepte = await depot.accepterDevis(cree.id);

    expect(accepte.statut).toBe("ACCEPTE");
    expect(accepte.montantFinal).toBe(cree.montantEstime);
    expect(accepte.historique).toContain("Accepté");
  });
});

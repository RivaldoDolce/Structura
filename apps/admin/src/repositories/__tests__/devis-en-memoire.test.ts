import { describe, expect, it } from "vitest";

import { DevisEnMemoire } from "../devis-en-memoire";

import type { SaisieCreationDevis, SaisieDevis } from "@/schemas/devis";

function saisieValide(
  overrides: Partial<SaisieCreationDevis> = {}
): SaisieCreationDevis {
  return {
    reference: "DV-TEST-01",
    leadId: null,
    clientNom: "M. Diaw Bâtiment",
    clientEmail: "diaw@exemple.sn",
    clientTelephone: "+221 77 123 45 67",
    montantEstime: 15_000_000,
    montantFinal: null,
    expiration: "2026-11-30",
    pdf: null,
    notes: "Devis pour villa R+1",
    historique: null,
    ...overrides,
  };
}

function editionValide(overrides: Partial<SaisieDevis> = {}): SaisieDevis {
  const { reference: _reference, ...champs } = saisieValide();
  void _reference;
  return { ...champs, ...overrides };
}

async function devisEnCours(magasin: DevisEnMemoire) {
  const devis = await magasin.creer(saisieValide());
  await magasin.qualifier(devis.id);
  return magasin.commencer(devis.id);
}

describe("Magasin des devis", () => {
  it("crée un devis reçu, sans montant final", async () => {
    const magasin = new DevisEnMemoire([]);
    const devis = await magasin.creer(saisieValide({ montantFinal: 99_000_000 }));

    expect(devis.statut).toBe("RECU");
    expect(devis.montantFinal).toBeNull();
    expect(devis.reference).toBe("DV-TEST-01");
    expect(devis.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("refuse une référence déjà prise", async () => {
    const magasin = new DevisEnMemoire([]);
    await magasin.creer(saisieValide());
    await expect(magasin.creer(saisieValide())).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("suit le parcours reçu → qualifié → en cours → accepté", async () => {
    const magasin = new DevisEnMemoire([]);
    const devis = await magasin.creer(saisieValide());

    expect((await magasin.qualifier(devis.id)).statut).toBe("QUALIFIE");
    expect((await magasin.commencer(devis.id)).statut).toBe("EN_COURS");

    const accepte = await magasin.accepter(devis.id);
    expect(accepte.statut).toBe("ACCEPTE");
    expect(accepte.montantFinal).toBe(15_000_000);
  });

  it("conserve le montant final négocié quand il est fourni", async () => {
    const magasin = new DevisEnMemoire([]);
    const enCours = await devisEnCours(magasin);
    const modifie = await magasin.modifier(
      enCours.id,
      editionValide({ montantFinal: 16_500_000 })
    );

    const accepte = await magasin.accepter(modifie.id);
    expect(accepte.montantFinal).toBe(16_500_000);
  });

  it("remet un devis qualifié en reçu", async () => {
    const magasin = new DevisEnMemoire([]);
    const devis = await magasin.creer(saisieValide());
    await magasin.qualifier(devis.id);

    expect((await magasin.remettreEnRecu(devis.id)).statut).toBe("RECU");
  });

  it("refuse une transition hors machine à états", async () => {
    const magasin = new DevisEnMemoire([]);
    const devis = await magasin.creer(saisieValide());

    await expect(magasin.accepter(devis.id)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("refuse et expire un devis ouvert", async () => {
    const magasin = new DevisEnMemoire([]);
    const aRefuser = await magasin.creer(saisieValide({ reference: "DV-TEST-REFUS" }));
    const aExpirer = await magasin.creer(saisieValide({ reference: "DV-TEST-EXPIRE" }));

    expect((await magasin.refuser(aRefuser.id)).statut).toBe("REFUSE");
    expect((await magasin.expirer(aExpirer.id)).statut).toBe("EXPIRE");
  });

  it("refuse de modifier un devis accepté", async () => {
    const magasin = new DevisEnMemoire([]);
    const enCours = await devisEnCours(magasin);
    const accepte = await magasin.accepter(enCours.id);

    await expect(
      magasin.modifier(accepte.id, editionValide())
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("refuse de rejouer une transition terminale", async () => {
    const magasin = new DevisEnMemoire([]);
    const devis = await magasin.creer(saisieValide());
    await magasin.refuser(devis.id);

    await expect(magasin.expirer(devis.id)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("ajoute chaque transition à l'historique", async () => {
    const magasin = new DevisEnMemoire([]);
    const devis = await magasin.creer(saisieValide());
    const qualifie = await magasin.qualifier(devis.id);

    expect(qualifie.historique).toContain("Qualifié");
  });

  it("refuse un identifiant mal formé et un devis inconnu", async () => {
    const magasin = new DevisEnMemoire([]);

    await expect(
      magasin.modifier("invalide", editionValide())
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      magasin.modifier("3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0d99", editionValide())
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

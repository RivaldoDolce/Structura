import { describe, expect, it, vi } from "vitest";

import { AuditJournal, type AuditRecord } from "@/backend/audit/journal";

import { createFichierService, type FichierRepository } from "./service";

const PEPPER = "p".repeat(32);
const PDF_VALIDE = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);

function construction() {
  const audits: AuditRecord[] = [];
  const ecrites: Array<{ chemin: string; octets: Uint8Array }> = [];
  const repository: FichierRepository = {
    creer: vi.fn(async (entree) => ({
      id: "b2c3d4e5-6f7a-4b8c-9d0e-1f2a3b4c5d66",
      nomOriginal: entree.nomOriginal,
      cheminStocke: entree.cheminStocke,
      mime: entree.mime,
      taille: entree.taille,
    })),
    lierAuDevis: vi.fn(async ({ ids }) => ids.length),
    compterParDevis: vi.fn(async () => 0),
  };
  const stockage = {
    ecrire: vi.fn(async (chemin: string, octets: Uint8Array) => {
      ecrites.push({ chemin, octets });
    }),
    supprimer: vi.fn(async () => {}),
  };
  const audit = new AuditJournal(
    {
      save: async (record) => {
        audits.push(record);
      },
    },
    { pepper: PEPPER }
  );
  const service = createFichierService({ repository, stockage, audit });
  return { service, repository, stockage, audits, ecrites };
}

describe("enregistrement d'une pièce", () => {
  it("stocke un PDF sous un chemin UUID avec extension déduite du contenu", async () => {
    const { service, stockage, audits } = construction();

    const piece = await service.enregistrer({
      nomFourni: "../plan maison.pdf",
      octets: PDF_VALIDE,
    });

    expect(piece.nom).toBe("plan maison.pdf");
    expect(stockage.ecrire).toHaveBeenCalledTimes(1);
    const chemin = vi.mocked(stockage.ecrire).mock.calls[0][0];
    expect(chemin).toMatch(/^fichiers-devis\/[0-9a-f-]{36}\.pdf$/);
    expect(audits.some((a) => a.action === "devis.piece")).toBe(true);
  });

  it("refuse un contenu exécutable : le nom et l'en-tête déclaré ne comptent pas", async () => {
    const { service, stockage } = construction();
    const script = new TextEncoder().encode("#!/bin/sh\nrm -rf /\n");

    await expect(
      service.enregistrer({ nomFourni: "logo.png", octets: script })
    ).rejects.toMatchObject({ status: 415 });
    expect(stockage.ecrire).not.toHaveBeenCalled();
  });

  it("refuse un fichier vide et un fichier au-delà de 10 Mo", async () => {
    const { service } = construction();

    await expect(
      service.enregistrer({ nomFourni: "a.pdf", octets: new Uint8Array(0) })
    ).rejects.toMatchObject({ status: 400 });

    const gros = new Uint8Array(10 * 1024 * 1024 + 1);
    gros.set(PDF_VALIDE.subarray(0, 4));
    await expect(
      service.enregistrer({ nomFourni: "gros.pdf", octets: gros })
    ).rejects.toMatchObject({ status: 413 });
  });

  it("refuse plus de 5 pièces et des identifiants non UUID", async () => {
    const { service } = construction();

    await expect(
      service.lierAuDevis(
        "d3c4b5a6-7e8f-4a9b-8c0d-1e2f3a4b5c77",
        new Array(6).fill("c3d4e5f6-a7b8-4c9d-8e0f-1a2b3c4d5e88")
      )
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      service.lierAuDevis("d3c4b5a6-7e8f-4a9b-8c0d-1e2f3a4b5c77", ["pas-un-uuid"])
    ).rejects.toMatchObject({ status: 400 });
  });

  it("n'accepte une liaison que si toutes les pièces ont été rattachées", async () => {
    const { service, repository } = construction();
    vi.mocked(repository.lierAuDevis).mockResolvedValue(1);
    const ids = ["c3d4e5f6-a7b8-4c9d-8e0f-1a2b3c4d5e88", "d4e5f6a7-b8c9-4d0e-8f1a-2b3c4d5e6f99"];

    await expect(
      service.lierAuDevis("d3c4b5a6-7e8f-4a9b-8c0d-1e2f3a4b5c77", ids)
    ).rejects.toMatchObject({ status: 400 });
  });

  it("ignore une liste vide de pièces", async () => {
    const { service, repository } = construction();

    await service.lierAuDevis("d3c4b5a6-7e8f-4a9b-8c0d-1e2f3a4b5c77", []);

    expect(repository.lierAuDevis).not.toHaveBeenCalled();
  });
});

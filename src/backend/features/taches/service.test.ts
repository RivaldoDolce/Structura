import { describe, expect, it, vi } from "vitest";

import { AuditJournal, type AuditRecord } from "@/backend/audit/journal";
import { createSecurityContext, type SecurityContext } from "@/backend/security/authorization";

import {
  createTaskService,
  type TacheCreation,
  type TacheRecord,
  type TacheRepository,
} from "./service";

const CLIENT_ID = "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11";
const CHEF_ID = "7a2d4c66-1b20-4f3a-8c5e-2d9b6a4e1c33";
const SUPER_ID = "1b2c3d4e-5f60-4718-9a2b-3c4d5e6f7a88";
const PROJET_ID = "5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a99";
const TACHE_ID = "aa1b2c3d-4e5f-4671-8293-a4b5c6d7e8f9";
const PEPPER = "p".repeat(32);
const MAINTENANT = new Date("2026-01-15T10:00:00.000Z");

function contexte(role: "CLIENT" | "CHEF_DE_PROJET" | "SUPER_ADMIN", id: string): SecurityContext {
  return createSecurityContext({
    id,
    role,
    active: true,
    emailVerified: true,
    mfaLevel: "aal2",
    sessionId: "session-1",
  });
}

function tache(overrides: Partial<TacheRecord> = {}): TacheRecord {
  return {
    id: TACHE_ID,
    chantierId: PROJET_ID,
    titre: "Fondations",
    description: null,
    statut: "A_FAIRE",
    priorite: "NORMALE",
    dateDebut: new Date("2026-02-02T00:00:00.000Z"),
    dateFin: null,
    montantFcfa: 1_500_000,
    ordre: 0,
    ...overrides,
  };
}

function construction(options: { assigne?: boolean } = {}) {
  const audits: AuditRecord[] = [];
  const repository: TacheRepository = {
    listByChantier: vi.fn(async () => [tache()]),
    find: vi.fn(async (id: string) => (id === TACHE_ID ? tache() : null)),
    create: vi.fn(async (input: TacheCreation) =>
      tache({
        titre: input.titre,
        description: input.description,
        priorite: input.priorite,
        dateDebut: input.dateDebut ?? undefined,
        dateFin: input.dateFin ?? undefined,
        montantFcfa: input.montantFcfa,
      })
    ),
    update: vi.fn(async (_id: string, modifications: Partial<TacheRecord>) => tache(modifications)),
    delete: vi.fn(async () => true),
    chantierExiste: vi.fn(async () => true),
    clientDuChantier: vi.fn(async () => CLIENT_ID),
    isAssigned: vi.fn(async () => options.assigne ?? true),
  };
  const audit = new AuditJournal(
    {
      save: async (record) => {
        audits.push(record);
      },
    },
    { pepper: PEPPER }
  );
  const service = createTaskService({ repository, audit, now: () => MAINTENANT });
  return { repository, audits, service };
}

const SAISIE = {
  titre: "Élévation murs",
  description: "Béton armé, niveau RDC",
  priorite: "NORMALE" as const,
  dateDebut: "2026-02-20T00:00:00.000Z",
  montantFcfa: 750_000,
};

describe("service tâches", () => {
  describe("création", () => {
    it("le chef de projet crée une tâche sur son chantier attribué, auditée", async () => {
      const { repository, audits, service } = construction({ assigne: true });

      const creee = await service.create(
        contexte("CHEF_DE_PROJET", CHEF_ID),
        PROJET_ID,
        SAISIE,
        {}
      );

      expect(repository.create).toHaveBeenCalledTimes(1);
      expect(creee.titre).toBe("Élévation murs");
      expect(creee.montantFcfa).toBe(750_000);
      expect(audits.some((a) => a.action === "tache.creee")).toBe(true);
    });

    it("refuse un chef de projet sans attribution active (403)", async () => {
      const { service } = construction({ assigne: false });

      await expect(
        service.create(contexte("CHEF_DE_PROJET", CHEF_ID), PROJET_ID, SAISIE, {})
      ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    });

    it("refuse un client qui voudrait créer une tâche (403)", async () => {
      const { service } = construction();

      await expect(
        service.create(contexte("CLIENT", CLIENT_ID), PROJET_ID, SAISIE, {})
      ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    });

    it("refuse un chantier inexistant (404)", async () => {
      const { service } = construction();
      const serviceLocal = service;
      vi.mocked(serviceLocal.deps.repository.chantierExiste).mockResolvedValue(false);

      await expect(
        service.create(contexte("SUPER_ADMIN", SUPER_ID), PROJET_ID, SAISIE, {})
      ).rejects.toMatchObject({ code: "INTROUVABLE", status: 404 });
    });

    it("refuse une saisie hors bornes : titre vide, montant négatif, dates inversées", async () => {
      const { service } = construction();

      await expect(
        service.create(contexte("SUPER_ADMIN", SUPER_ID), PROJET_ID, { ...SAISIE, titre: "a" }, {})
      ).rejects.toMatchObject({ code: "VALIDATION", status: 400 });

      await expect(
        service.create(
          contexte("SUPER_ADMIN", SUPER_ID),
          PROJET_ID,
          { ...SAISIE, montantFcfa: -1 },
          {}
        )
      ).rejects.toMatchObject({ code: "VALIDATION", status: 400 });

      await expect(
        service.create(
          contexte("SUPER_ADMIN", SUPER_ID),
          PROJET_ID,
          { ...SAISIE, dateFin: "2026-02-10T00:00:00.000Z" },
          {}
        )
      ).rejects.toMatchObject({ code: "VALIDATION", status: 400 });
    });
  });

  describe("lecture", () => {
    it("liste les tâches pour le chef attribué", async () => {
      const { repository, service } = construction({ assigne: true });

      const items = await service.list(contexte("CHEF_DE_PROJET", CHEF_ID), PROJET_ID);

      expect(repository.listByChantier).toHaveBeenCalledWith(PROJET_ID);
      expect(items).toHaveLength(1);
    });

    it("refuse le chef non attribué", async () => {
      const { service } = construction({ assigne: false });

      await expect(
        service.list(contexte("CHEF_DE_PROJET", CHEF_ID), PROJET_ID)
      ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
    });

    it("autorise le client propriétaire en lecture seule", async () => {
      const { service } = construction();

      const items = await service.list(contexte("CLIENT", CLIENT_ID), PROJET_ID);
      expect(items).toHaveLength(1);
    });

    it("refuse le client qui n'est pas propriétaire du chantier", async () => {
      const { service } = construction();
      const autreClient = "8e1c2b44-3c56-4d1e-9d79-0f6a1f0f2a22";
      vi.mocked(
        (service as unknown as { deps: { repository: TacheRepository } }).deps.repository
          .clientDuChantier
      ).mockResolvedValue("99999999-9999-4999-8999-999999999999");

      await expect(service.list(contexte("CLIENT", autreClient), PROJET_ID)).rejects.toMatchObject({
        code: "FORBIDDEN",
        status: 403,
      });
    });
  });

  describe("modification", () => {
    it("met à jour une tâche existante avec audit avant/après", async () => {
      const { audits, service } = construction({ assigne: true });

      const miseAJour = await service.update(
        contexte("CHEF_DE_PROJET", CHEF_ID),
        PROJET_ID,
        TACHE_ID,
        { montantFcfa: 900_000 },
        {}
      );

      expect(miseAJour.montantFcfa).toBe(900_000);
      const record = audits.find((a) => a.action === "tache.modifiee");
      expect(record).toBeDefined();
    });

    it("refuse la tâche qui n'appartient pas au chantier (404)", async () => {
      const { service } = construction({ assigne: true });
      vi.mocked(
        (service as unknown as { deps: { repository: TacheRepository } }).deps.repository.find
      ).mockResolvedValue({ ...tache(), chantierId: "77777777-7777-4777-8777-777777777777" });

      await expect(
        service.update(
          contexte("CHEF_DE_PROJET", CHEF_ID),
          PROJET_ID,
          TACHE_ID,
          { titre: "Détourné" },
          {}
        )
      ).rejects.toMatchObject({ code: "INTROUVABLE", status: 404 });
    });
  });

  describe("suppression", () => {
    it("supprime avec une trace d'audit", async () => {
      const { audits, service } = construction({ assigne: true });

      await service.delete(contexte("SUPER_ADMIN", SUPER_ID), PROJET_ID, TACHE_ID, {});

      const record = audits.find((a) => a.action === "tache.supprimee");
      expect(record).toBeDefined();
    });
  });
});

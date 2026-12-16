import { describe, expect, it, vi } from "vitest";

import { AuditJournal, type AuditRecord } from "@/backend/audit/journal";
import { createSecurityContext, type SecurityContext } from "@/backend/security/authorization";
import type { BackendRole } from "@/backend/security/permissions";

import { createProjectService, type ChantierRecord, type ChantierRepository } from "../service";

const CLIENT_ID = "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11";
const CHEF_ID = "7a2d4c66-1b20-4f3a-8c5e-2d9b6a4e1c33";
const ADMIN_ID = "9c8b7a66-5d44-4e33-8f22-1a0b9c8d7e66";
const SUPER_ID = "1b2c3d4e-5f60-4718-9a2b-3c4d5e6f7a88";
const PROJET_ID = "5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a99";
const PEPPER = "p".repeat(32);
const MAINTENANT = new Date("2026-01-15T10:00:00.000Z");

function contexte(role: BackendRole, id: string): SecurityContext {
  return createSecurityContext({
    id,
    role,
    active: true,
    emailVerified: true,
    mfaLevel: "aal2",
    sessionId: "session-1",
  });
}

function projet(overrides: Partial<ChantierRecord> = {}): ChantierRecord {
  return {
    id: PROJET_ID,
    reference: "CH-2026-001",
    titre: "Villa Bonapriso",
    localisation: "Douala",
    phaseActuelle: "ETUDE",
    pourcentageAvancement: 10,
    dateDebut: null,
    dateFinPrevue: null,
    clientId: CLIENT_ID,
    ...overrides,
  };
}

function construction() {
  const audits: AuditRecord[] = [];
  const repository: ChantierRepository = {
    listByClient: vi.fn(async () => ({ items: [projet()], total: 1 })),
    listByChef: vi.fn(async () => ({ items: [projet()], total: 1 })),
    listAll: vi.fn(async () => ({ items: [projet()], total: 1 })),
    findById: vi.fn(async () => projet()),
    isAssigned: vi.fn(async () => true),
    updateProgress: vi.fn(async (input) =>
      projet({
        pourcentageAvancement: input.pourcentageAvancement,
        phaseActuelle: input.phaseActuelle,
      })
    ),
    findUser: vi.fn(async () => ({ id: CHEF_ID, role: "CHEF_DE_PROJET" as const, active: true })),
    assign: vi.fn(async () => undefined),
    revoke: vi.fn(async () => true),
  };
  const audit = new AuditJournal(
    {
      save: async (record) => {
        audits.push(record);
      },
    },
    { pepper: PEPPER }
  );
  const service = createProjectService({ repository, audit, now: () => MAINTENANT });
  return { repository, audits, service };
}

describe("service chantiers", () => {
  describe("lecture", () => {
    it("liste les chantiers du client connecte, sans exposer son identifiant", async () => {
      const { repository, service } = construction();
      const resultat = await service.list(contexte("CLIENT", CLIENT_ID), { page: 1, pageSize: 20 });

      expect(repository.listByClient).toHaveBeenCalledWith({
        clientId: CLIENT_ID,
        offset: 0,
        limit: 20,
      });
      expect(repository.listAll).not.toHaveBeenCalled();
      expect(resultat.items).toHaveLength(1);
      expect(resultat.items[0]).not.toHaveProperty("clientId");
    });

    it("limite le chef de projet a ses attributions actives", async () => {
      const { repository, service } = construction();
      await service.list(contexte("CHEF_DE_PROJET", CHEF_ID), { page: 2, pageSize: 10 });

      expect(repository.listByChef).toHaveBeenCalledWith({
        chefProjetId: CHEF_ID,
        offset: 10,
        limit: 10,
      });
      expect(repository.listAll).not.toHaveBeenCalled();
    });

    it("reserve la vue globale au proprietaire", async () => {
      const { repository, service } = construction();
      await expect(
        service.list(contexte("ADMIN", ADMIN_ID), { page: 1, pageSize: 20 })
      ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
      await service.list(contexte("SUPER_ADMIN", SUPER_ID), { page: 1, pageSize: 20 });
      expect(repository.listAll).toHaveBeenCalledTimes(1);
    });

    it("borne le numero de page pour eviter un offset abusif", async () => {
      const { repository, service } = construction();
      const resultat = await service.list(contexte("SUPER_ADMIN", SUPER_ID), {
        page: Number.MAX_SAFE_INTEGER,
        pageSize: 20,
      });
      expect(resultat.page).toBe(10_000);
      expect(repository.listAll).toHaveBeenCalledWith({ offset: 199_980, limit: 20 });
    });

    it("borne la pagination a cent elements", async () => {
      const { repository, service } = construction();
      const resultat = await service.list(contexte("SUPER_ADMIN", SUPER_ID), {
        page: 0,
        pageSize: 1000,
      });
      expect(resultat.page).toBe(1);
      expect(resultat.pageSize).toBe(100);
      expect(repository.listAll).toHaveBeenCalledWith({ offset: 0, limit: 100 });
    });

    it("renvoie 404 pour le chantier dun autre client", async () => {
      const { repository, service } = construction();
      vi.mocked(repository.findById).mockResolvedValue(projet({ clientId: SUPER_ID }));

      await expect(service.get(contexte("CLIENT", CLIENT_ID), PROJET_ID)).rejects.toMatchObject({
        code: "INTROUVABLE",
        status: 404,
      });
    });

    it("renvoie 404 pour un chef de projet non attribue", async () => {
      const { repository, service } = construction();
      vi.mocked(repository.isAssigned).mockResolvedValue(false);

      await expect(
        service.get(contexte("CHEF_DE_PROJET", CHEF_ID), PROJET_ID)
      ).rejects.toMatchObject({
        code: "INTROUVABLE",
      });
    });

    it("renvoie 404 pour un chantier inexistant", async () => {
      const { repository, service } = construction();
      vi.mocked(repository.findById).mockResolvedValue(null);

      await expect(service.get(contexte("SUPER_ADMIN", SUPER_ID), PROJET_ID)).rejects.toMatchObject(
        {
          code: "INTROUVABLE",
        }
      );
    });

    it("autorise le chef de projet attribue", async () => {
      const { service } = construction();
      const resultat = await service.get(contexte("CHEF_DE_PROJET", CHEF_ID), PROJET_ID);
      expect(resultat.id).toBe(PROJET_ID);
      expect(resultat).not.toHaveProperty("clientId");
    });
  });

  describe("avancement", () => {
    it("met a jour un chantier attribue et journalise l action", async () => {
      const { repository, audits, service } = construction();
      const resultat = await service.updateProgress(contexte("CHEF_DE_PROJET", CHEF_ID), {
        id: PROJET_ID,
        pourcentageAvancement: 45,
        phaseActuelle: "ELEVATION",
      });

      expect(resultat.pourcentageAvancement).toBe(45);
      expect(resultat.phaseActuelle).toBe("ELEVATION");
      expect(repository.updateProgress).toHaveBeenCalledWith({
        id: PROJET_ID,
        pourcentageAvancement: 45,
        phaseActuelle: "ELEVATION",
        updatedAt: MAINTENANT,
        requiredChefId: CHEF_ID,
      });
      expect(audits).toHaveLength(1);
      expect(audits[0].action).toBe("chantier.avancement");
      expect(audits[0].actorId).toBe(CHEF_ID);
    });

    it("ne revalide pas d attribution pour le proprietaire", async () => {
      const { repository, service } = construction();
      await service.updateProgress(contexte("SUPER_ADMIN", SUPER_ID), {
        id: PROJET_ID,
        pourcentageAvancement: 80,
        phaseActuelle: "LIVRAISON",
      });

      expect(repository.updateProgress).toHaveBeenCalledWith(
        expect.objectContaining({ requiredChefId: null })
      );
    });

    it("refuse un chef de projet non attribue", async () => {
      const { repository, service } = construction();
      vi.mocked(repository.isAssigned).mockResolvedValue(false);

      await expect(
        service.updateProgress(contexte("CHEF_DE_PROJET", CHEF_ID), {
          id: PROJET_ID,
          pourcentageAvancement: 45,
          phaseActuelle: "ELEVATION",
        })
      ).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
      expect(repository.updateProgress).not.toHaveBeenCalled();
    });

    it("refuse un pourcentage hors bornes sans toucher a la base", async () => {
      const { repository, service } = construction();
      for (const pourcentageAvancement of [-1, 101, 12.5]) {
        await expect(
          service.updateProgress(contexte("CHEF_DE_PROJET", CHEF_ID), {
            id: PROJET_ID,
            pourcentageAvancement,
            phaseActuelle: "ELEVATION",
          })
        ).rejects.toMatchObject({ code: "VALIDATION" });
      }
      expect(repository.updateProgress).not.toHaveBeenCalled();
    });

    it("refuse une phase inconnue", async () => {
      const { repository, service } = construction();
      await expect(
        service.updateProgress(contexte("CHEF_DE_PROJET", CHEF_ID), {
          id: PROJET_ID,
          pourcentageAvancement: 45,
          phaseActuelle: "LUNE" as never,
        })
      ).rejects.toMatchObject({ code: "VALIDATION" });
      expect(repository.updateProgress).not.toHaveBeenCalled();
    });

    it("interdit au client de modifier un avancement", async () => {
      const { service } = construction();
      await expect(
        service.updateProgress(contexte("CLIENT", CLIENT_ID), {
          id: PROJET_ID,
          pourcentageAvancement: 100,
          phaseActuelle: "LIVRAISON",
        })
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
    });
  });

  describe("attribution", () => {
    it("attribue un chantier a un chef de projet actif et journalise", async () => {
      const { repository, audits, service } = construction();
      await service.assign(contexte("SUPER_ADMIN", SUPER_ID), {
        projectId: PROJET_ID,
        chefProjetId: CHEF_ID,
      });

      expect(repository.assign).toHaveBeenCalledWith({
        projectId: PROJET_ID,
        chefProjetId: CHEF_ID,
        actorId: SUPER_ID,
        at: MAINTENANT,
      });
      expect(audits[0].action).toBe("chantier.attribution");
      expect(audits[0].entityId).toBe(PROJET_ID);
    });

    it("interdit au chef de projet de s attribuer un chantier", async () => {
      const { repository, service } = construction();
      await expect(
        service.assign(contexte("CHEF_DE_PROJET", CHEF_ID), {
          projectId: PROJET_ID,
          chefProjetId: CHEF_ID,
        })
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
      expect(repository.assign).not.toHaveBeenCalled();
    });

    it("refuse une cible qui nest pas chef de projet", async () => {
      const { repository, service } = construction();
      vi.mocked(repository.findUser).mockResolvedValue({
        id: CLIENT_ID,
        role: "CLIENT",
        active: true,
      });

      await expect(
        service.assign(contexte("SUPER_ADMIN", SUPER_ID), {
          projectId: PROJET_ID,
          chefProjetId: CLIENT_ID,
        })
      ).rejects.toMatchObject({ code: "VALIDATION" });
      expect(repository.assign).not.toHaveBeenCalled();
    });

    it("refuse une cible inactive", async () => {
      const { repository, service } = construction();
      vi.mocked(repository.findUser).mockResolvedValue({
        id: CHEF_ID,
        role: "CHEF_DE_PROJET",
        active: false,
      });

      await expect(
        service.assign(contexte("SUPER_ADMIN", SUPER_ID), {
          projectId: PROJET_ID,
          chefProjetId: CHEF_ID,
        })
      ).rejects.toMatchObject({ code: "VALIDATION" });
    });

    it("refuse une auto-attribution meme pour le proprietaire", async () => {
      const { repository, service } = construction();
      vi.mocked(repository.findUser).mockResolvedValue({
        id: SUPER_ID,
        role: "SUPER_ADMIN",
        active: true,
      });

      await expect(
        service.assign(contexte("SUPER_ADMIN", SUPER_ID), {
          projectId: PROJET_ID,
          chefProjetId: SUPER_ID,
        })
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
    });

    it("refuse une cible inexistante", async () => {
      const { repository, service } = construction();
      vi.mocked(repository.findUser).mockResolvedValue(null);

      await expect(
        service.assign(contexte("SUPER_ADMIN", SUPER_ID), {
          projectId: PROJET_ID,
          chefProjetId: CHEF_ID,
        })
      ).rejects.toMatchObject({ code: "VALIDATION" });
    });
  });

  describe("revocation", () => {
    it("revoque une attribution active et journalise l auteur", async () => {
      const { repository, audits, service } = construction();
      const resultat = await service.revoke(contexte("SUPER_ADMIN", SUPER_ID), {
        projectId: PROJET_ID,
        chefProjetId: CHEF_ID,
      });

      expect(resultat).toEqual({ revoque: true });
      expect(repository.revoke).toHaveBeenCalledWith({
        projectId: PROJET_ID,
        chefProjetId: CHEF_ID,
        at: MAINTENANT,
      });
      expect(audits[0].action).toBe("chantier.attribution.revoquee");
      expect(audits[0].actorId).toBe(SUPER_ID);
    });

    it("reste idempotent lorsque l attribution est deja inactive", async () => {
      const { repository, audits, service } = construction();
      vi.mocked(repository.revoke).mockResolvedValue(false);

      await expect(
        service.revoke(contexte("SUPER_ADMIN", SUPER_ID), {
          projectId: PROJET_ID,
          chefProjetId: CHEF_ID,
        })
      ).resolves.toEqual({ revoque: false });
      expect(audits).toHaveLength(0);
    });

    it("refuse la revocation a un chef de projet", async () => {
      const { repository, service } = construction();
      await expect(
        service.revoke(contexte("CHEF_DE_PROJET", CHEF_ID), {
          projectId: PROJET_ID,
          chefProjetId: CHEF_ID,
        })
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
      expect(repository.revoke).not.toHaveBeenCalled();
    });

    it("renvoie 404 pour un chantier inconnu", async () => {
      const { repository, service } = construction();
      vi.mocked(repository.findById).mockResolvedValue(null);

      await expect(
        service.revoke(contexte("SUPER_ADMIN", SUPER_ID), {
          projectId: PROJET_ID,
          chefProjetId: CHEF_ID,
        })
      ).rejects.toMatchObject({ code: "INTROUVABLE" });
    });
  });
});

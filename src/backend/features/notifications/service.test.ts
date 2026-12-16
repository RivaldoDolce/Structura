import { describe, expect, it, vi } from "vitest";

import { AuditJournal, type AuditRecord } from "@/backend/audit/journal";

import {
  createNotificationService,
  type NotificationRepository,
  type TacheEcheance,
} from "./service";

const PEPPER = "p".repeat(32);
const MAINTENANT = new Date("2026-01-15T10:00:00.000Z");
const HORIZON = 14;

function tache(overrides: Partial<TacheEcheance> = {}): TacheEcheance {
  return {
    tacheId: "aa1b2c3d-4e5f-4671-8293-a4b5c6d7e8f9",
    titre: "Fondations",
    montantFcfa: 1_500_000,
    dateDebut: new Date("2026-01-25T00:00:00.000Z"),
    chantierId: "5e6f7a8b-9c0d-4e1f-8a2b-3c4d5e6f7a99",
    chantierTitre: "Villa Bonapriso",
    clientId: "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11",
    ...overrides,
  };
}

function construction() {
  const audits: AuditRecord[] = [];
  const repository: NotificationRepository = {
    tachesPaiementAvenir: vi.fn(async () => [tache()]),
    existeNotificationTache: vi.fn(async () => false),
    creer: vi.fn(async () => {}),
  };
  const audit = new AuditJournal(
    {
      save: async (record) => {
        audits.push(record);
      },
    },
    { pepper: PEPPER }
  );
  const service = createNotificationService({
    repository,
    audit,
    now: () => MAINTENANT,
  });
  return { repository, audits, service };
}

describe("notifications d'échéance", () => {
  it("notifie une tâche payante commençant sous 14 jours et persiste une notification", async () => {
    const { repository, audits, service } = construction();

    const resultat = await service.notifierEcheances({ horizonJours: HORIZON });

    expect(repository.tachesPaiementAvenir).toHaveBeenCalledWith({
      de: MAINTENANT,
      a: new Date(MAINTENANT.getTime() + HORIZON * 24 * 60 * 60 * 1000),
    });
    expect(repository.creer).toHaveBeenCalledTimes(1);
    const appel = vi.mocked(repository.creer).mock.calls[0][0];
    expect(appel.userId).toBe(tache().clientId);
    expect(appel.type).toBe("PAIEMENT_TACHE");
    expect(appel.lien).toBe("/compte/chantier/" + tache().chantierId);
    expect(appel.metadata).toMatchObject({ tacheId: tache().tacheId });
    // Intl fr-FR sépare les milliers par une espace insécable fine.
    expect(appel.message).toMatch(/1\s500\s000/);
    expect(resultat.notifiees).toBe(1);
    expect(resultat.ignorees).toBe(0);
    expect(audits.some((a) => a.action === "notification.echeance")).toBe(true);
  });

  it("ne recrée pas une notification déjà émise pour la même tâche (dédup)", async () => {
    const { repository, service } = construction();
    vi.mocked(repository.existeNotificationTache).mockResolvedValue(true);

    const resultat = await service.notifierEcheances({ horizonJours: HORIZON });

    expect(repository.creer).not.toHaveBeenCalled();
    expect(resultat.notifiees).toBe(0);
    expect(resultat.ignorees).toBe(1);
  });

  it("ignore les tâches sans montant ou sans date de début (le dépôt les filtre)", async () => {
    const { repository, service } = construction();
    vi.mocked(repository.tachesPaiementAvenir).mockResolvedValue([]);

    const resultat = await service.notifierEcheances({ horizonJours: HORIZON });

    expect(repository.creer).not.toHaveBeenCalled();
    expect(resultat.notifiees).toBe(0);
    expect(resultat.ignorees).toBe(0);
  });

  it("refuse un horizon hors bornes (0 ou > 60 jours)", async () => {
    const { service } = construction();

    await expect(service.notifierEcheances({ horizonJours: 0 })).rejects.toThrow();
    await expect(service.notifierEcheances({ horizonJours: 90 })).rejects.toThrow();
  });
});

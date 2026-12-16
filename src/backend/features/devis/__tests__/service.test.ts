import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuditJournal, type AuditRecord } from "@/backend/audit/journal";
import { ApiError } from "@/backend/core/errors";

import {
  QuoteReferenceConflict,
  createQuoteService,
  generateQuoteReference,
  type QuoteRepository,
} from "../service";
import type { DevisRequest } from "../schema";

const DEVIS_ID = "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11";
const PEPPER = "p".repeat(32);
const MAINTENANT = new Date("2026-01-15T10:00:00.000Z");

const DEMANDE: DevisRequest = {
  type: "INGENIERIE",
  nom: "Awa Ngo Bassong",
  email: "awa@example.com",
  telephone: "+237690000000",
  description: "Etude structurelle.",
  superficieM2: 180,
  nbNiveaux: 2,
  details: { typeProjet: "construction-neuve", whatsapp: true },
};

function construction() {
  const audits: AuditRecord[] = [];
  const repository: QuoteRepository = {
    create: vi.fn(async () => ({ id: DEVIS_ID })),
  };
  const audit = new AuditJournal(
    {
      save: async (record) => {
        audits.push(record);
      },
    },
    { pepper: PEPPER }
  );
  const service = createQuoteService({
    repository,
    audit,
    pepper: PEPPER,
    now: () => MAINTENANT,
  });
  return { repository, audits, service };
}

describe("service de demande de devis", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("cree le devis, le lead et un jeton de reclamation sans exposer le jeton en base", async () => {
    const { repository, audits, service } = construction();
    const resultat = await service.submit({
      request: DEMANDE,
      ip: "203.0.113.7",
      userAgent: "Mozilla/5.0",
      requestId: "req-1",
    });

    expect(resultat.ignored).toBe(false);
    expect(resultat.reference).toMatch(/^DV-202601-[A-Z2-9]{8}$/);
    expect(resultat.claimToken).toMatch(/^[A-Za-z0-9_-]{43}$/);

    const entree = vi.mocked(repository.create).mock.calls[0][0];
    expect(entree.reference).toBe(resultat.reference);
    expect(entree.request.details).toEqual({
      typeProjet: "construction-neuve",
      whatsapp: true,
    });
    expect(entree.expiresAt).toEqual(new Date("2026-02-14T10:00:00.000Z"));
    expect(entree.claim.expiresAt).toEqual(new Date("2026-01-22T10:00:00.000Z"));
    expect(entree.claim.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(entree.claim.tokenHash).not.toBe(resultat.claimToken);

    expect(audits).toHaveLength(1);
    expect(audits[0].action).toBe("devis.cree");
    expect(audits[0].actorId).toBeNull();
    expect(JSON.stringify(audits[0].metadata)).not.toContain("awa@example.com");
    expect(JSON.stringify(audits[0].metadata)).not.toContain("Awa");
  });

  it("ignore silencieusement un robot sans rien persister", async () => {
    const { repository, audits, service } = construction();
    const resultat = await service.submit({
      request: { ...DEMANDE, siteWeb: "https://spam.test" },
      ip: "203.0.113.7",
      userAgent: "bot",
      requestId: "req-2",
    });

    expect(resultat.ignored).toBe(true);
    expect(resultat.claimToken).toBeNull();
    expect(resultat.reference).toMatch(/^DV-202601-[A-Z2-9]{8}$/);
    expect(repository.create).not.toHaveBeenCalled();
    expect(audits[0].action).toBe("devis.piege");
  });

  it("reessaie avec une autre reference en cas de collision", async () => {
    const { repository, service } = construction();
    vi.mocked(repository.create)
      .mockRejectedValueOnce(new QuoteReferenceConflict())
      .mockResolvedValueOnce({ id: DEVIS_ID });

    const resultat = await service.submit({
      request: DEMANDE,
      ip: null,
      userAgent: null,
      requestId: null,
    });

    expect(repository.create).toHaveBeenCalledTimes(2);
    expect(resultat.reference).toMatch(/^DV-202601-[A-Z2-9]{8}$/);
  });

  it("echoue proprement apres trois collisions", async () => {
    const { repository, service } = construction();
    vi.mocked(repository.create).mockRejectedValue(new QuoteReferenceConflict());

    await expect(
      service.submit({ request: DEMANDE, ip: null, userAgent: null, requestId: null })
    ).rejects.toMatchObject({ code: "CONFLIT" });
    expect(repository.create).toHaveBeenCalledTimes(3);
  });

  it("ne masque pas une panne dinfrastructure", async () => {
    const { repository, service } = construction();
    vi.mocked(repository.create).mockRejectedValue(new Error("base indisponible"));

    await expect(
      service.submit({ request: DEMANDE, ip: null, userAgent: null, requestId: null })
    ).rejects.toBeInstanceOf(Error);
  });

  it("genere des references non sequentielles et de longueur fixe", () => {
    const references = new Set(
      Array.from({ length: 200 }, () => generateQuoteReference(MAINTENANT))
    );
    expect(references.size).toBeGreaterThan(190);
    for (const reference of references) {
      expect(reference).toMatch(/^DV-202601-[A-Z2-9]{8}$/);
    }
  });

  it("refuse un identifiant de devis absent", async () => {
    const { repository, service } = construction();
    vi.mocked(repository.create).mockResolvedValue({ id: "pas-un-uuid" });
    await expect(
      service.submit({ request: DEMANDE, ip: null, userAgent: null, requestId: null })
    ).rejects.toBeInstanceOf(ApiError);
  });
});

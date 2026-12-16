import { beforeEach, describe, expect, it, vi } from "vitest";

import { PrismaClaimStore } from "../prisma-claim-store";

const mocks = vi.hoisted(() => ({ transaction: vi.fn() }));

vi.mock("@/backend/core/db", () => ({
  db: {
    $transaction: (callback: (transaction: unknown) => Promise<unknown>) =>
      mocks.transaction(callback),
  },
}));

const DEVIS_ID = "9a1c2b44-3c56-4d1e-9d79-0f6a1f0f2a22";
const USER_ID = "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11";
const AUTRE_ID = "7b1c2b44-3c56-4d1e-9d79-0f6a1f0f2a33";
const MAINTENANT = new Date("2026-09-13T10:00:00.000Z");
const HASH = "a".repeat(64);

interface TransactionFactice {
  jetonReclamationDevis: {
    findUnique: ReturnType<typeof vi.fn>;
    updateMany: ReturnType<typeof vi.fn>;
  };
  devis: { updateMany: ReturnType<typeof vi.fn> };
}

function transactionFactice(jeton: unknown, compteurMiseAJour = 1): TransactionFactice {
  return {
    jetonReclamationDevis: {
      findUnique: vi.fn().mockResolvedValue(jeton),
      updateMany: vi.fn().mockResolvedValue({ count: compteurMiseAJour }),
    },
    devis: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
  };
}

function jeton(overrides: Record<string, unknown> = {}) {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    devisId: DEVIS_ID,
    expireLe: new Date("2026-09-20T10:00:00.000Z"),
    utiliseLe: null,
    utiliseParId: null,
    devis: { userId: null },
    ...overrides,
  };
}

function brancher(transaction: TransactionFactice): void {
  mocks.transaction.mockImplementation(
    async (callback: (value: TransactionFactice) => Promise<unknown>) => callback(transaction)
  );
}

describe("PrismaClaimStore", () => {
  beforeEach(() => {
    mocks.transaction.mockReset();
  });

  it("refuse un jeton inconnu sans aucune écriture", async () => {
    const transaction = transactionFactice(null);
    brancher(transaction);
    await expect(new PrismaClaimStore().consume(HASH, USER_ID, MAINTENANT)).resolves.toEqual({
      status: "unknown",
      devisId: null,
    });
    expect(transaction.jetonReclamationDevis.updateMany).not.toHaveBeenCalled();
  });

  it("refuse un jeton expiré sans lier le devis", async () => {
    const transaction = transactionFactice(
      jeton({ expireLe: new Date("2026-09-12T10:00:00.000Z") })
    );
    brancher(transaction);
    await expect(new PrismaClaimStore().consume(HASH, USER_ID, MAINTENANT)).resolves.toEqual({
      status: "expired",
      devisId: null,
    });
    expect(transaction.jetonReclamationDevis.updateMany).not.toHaveBeenCalled();
  });

  it("reste idempotent si le même compte a déjà consommé le jeton", async () => {
    const transaction = transactionFactice(
      jeton({ utiliseLe: MAINTENANT, utiliseParId: USER_ID, devis: { userId: USER_ID } })
    );
    brancher(transaction);
    await expect(new PrismaClaimStore().consume(HASH, USER_ID, MAINTENANT)).resolves.toEqual({
      status: "linked",
      devisId: DEVIS_ID,
    });
    expect(transaction.jetonReclamationDevis.updateMany).not.toHaveBeenCalled();
  });

  it("ne confirme pas un rattachement incohérent du même compte", async () => {
    const transaction = transactionFactice(
      jeton({ utiliseLe: MAINTENANT, utiliseParId: USER_ID, devis: { userId: null } })
    );
    brancher(transaction);
    await expect(new PrismaClaimStore().consume(HASH, USER_ID, MAINTENANT)).resolves.toEqual({
      status: "conflict",
      devisId: null,
    });
  });

  it("refuse un jeton déjà consommé par un autre compte", async () => {
    const transaction = transactionFactice(
      jeton({ utiliseLe: MAINTENANT, utiliseParId: AUTRE_ID, devis: { userId: AUTRE_ID } })
    );
    brancher(transaction);
    await expect(new PrismaClaimStore().consume(HASH, USER_ID, MAINTENANT)).resolves.toEqual({
      status: "already_used",
      devisId: null,
    });
  });

  it("refuse de rattacher un devis déjà possédé par un autre compte", async () => {
    const transaction = transactionFactice(jeton({ devis: { userId: AUTRE_ID } }));
    brancher(transaction);
    await expect(new PrismaClaimStore().consume(HASH, USER_ID, MAINTENANT)).resolves.toEqual({
      status: "conflict",
      devisId: null,
    });
    expect(transaction.jetonReclamationDevis.updateMany).not.toHaveBeenCalled();
  });

  it("consomme le jeton puis rattache le devis dans la même transaction", async () => {
    const transaction = transactionFactice(jeton());
    brancher(transaction);
    await expect(new PrismaClaimStore().consume(HASH, USER_ID, MAINTENANT)).resolves.toEqual({
      status: "linked",
      devisId: DEVIS_ID,
    });
    expect(transaction.jetonReclamationDevis.updateMany).toHaveBeenCalledWith({
      where: {
        id: "11111111-1111-4111-8111-111111111111",
        empreinte: HASH,
        utiliseLe: null,
        expireLe: { gt: MAINTENANT },
      },
      data: { utiliseLe: MAINTENANT, utiliseParId: USER_ID },
    });
    expect(transaction.devis.updateMany).toHaveBeenCalledWith({
      where: { id: DEVIS_ID, userId: null },
      data: { userId: USER_ID },
    });
  });

  it("échoue sans rattacher le devis si un autre réclame le jeton en course", async () => {
    const transaction = transactionFactice(jeton(), 0);
    brancher(transaction);
    await expect(new PrismaClaimStore().consume(HASH, USER_ID, MAINTENANT)).resolves.toEqual({
      status: "conflict",
      devisId: null,
    });
    expect(transaction.devis.updateMany).not.toHaveBeenCalled();
  });

  it("annule le rattachement si le devis a été lié entre la lecture et l écriture", async () => {
    const transaction = transactionFactice(jeton());
    transaction.devis.updateMany.mockResolvedValue({ count: 0 });
    brancher(transaction);
    await expect(new PrismaClaimStore().consume(HASH, USER_ID, MAINTENANT)).resolves.toEqual({
      status: "conflict",
      devisId: null,
    });
  });
});

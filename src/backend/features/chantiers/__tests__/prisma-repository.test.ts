import { beforeEach, describe, expect, it, vi } from "vitest";

import { PrismaChantierRepository } from "../prisma-repository";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
}));

vi.mock("@/backend/core/db", () => ({
  db: {
    $transaction: (callback: (transaction: unknown) => Promise<unknown>) =>
      mocks.transaction(callback),
  },
}));

interface TransactionFactice {
  $queryRaw: ReturnType<typeof vi.fn>;
  user: { findUnique: ReturnType<typeof vi.fn> };
  attributionChantier: {
    updateMany: ReturnType<typeof vi.fn>;
    upsert: ReturnType<typeof vi.fn>;
  };
}

function transactionFactice(cible: unknown): TransactionFactice {
  return {
    $queryRaw: vi.fn().mockResolvedValue([{ pg_advisory_xact_lock: null }]),
    user: { findUnique: vi.fn().mockResolvedValue(cible) },
    attributionChantier: {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      upsert: vi.fn().mockResolvedValue({ id: "attribution-1" }),
    },
  };
}

describe("PrismaChantierRepository — attribution", () => {
  beforeEach(() => {
    mocks.transaction.mockReset();
  });

  it("refuse une cible qui n est plus un chef de projet actif dans la transaction", async () => {
    const transaction = transactionFactice({
      role: "CHEF_DE_PROJET",
      actif: false,
      supprimeLe: null,
    });
    mocks.transaction.mockImplementation(
      async (callback: (value: TransactionFactice) => Promise<unknown>) => callback(transaction)
    );

    await expect(
      new PrismaChantierRepository().assign({
        projectId: "11111111-1111-4111-8111-111111111111",
        chefProjetId: "22222222-2222-4222-8222-222222222222",
        actorId: "33333333-3333-4333-8333-333333333333",
        at: new Date("2026-09-13T10:00:00.000Z"),
      })
    ).rejects.toMatchObject({ code: "VALIDATION", status: 400 });
    expect(transaction.attributionChantier.upsert).not.toHaveBeenCalled();
  });

  it("attribue lorsque la cible reste un chef de projet actif", async () => {
    const transaction = transactionFactice({
      role: "CHEF_DE_PROJET",
      actif: true,
      supprimeLe: null,
    });
    mocks.transaction.mockImplementation(
      async (callback: (value: TransactionFactice) => Promise<unknown>) => callback(transaction)
    );

    await new PrismaChantierRepository().assign({
      projectId: "11111111-1111-4111-8111-111111111111",
      chefProjetId: "22222222-2222-4222-8222-222222222222",
      actorId: "33333333-3333-4333-8333-333333333333",
      at: new Date("2026-09-13T10:00:00.000Z"),
    });
    expect(transaction.attributionChantier.upsert).toHaveBeenCalledTimes(1);
  });
});

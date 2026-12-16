import { describe, expect, it } from "vitest";

import { MemoryIdempotencyStore, hashIdempotencyKey, isIdempotencyKey } from "../idempotency";

const PEPPER = "p".repeat(32);
const MAINTENANT = new Date("2026-01-01T00:00:00.000Z");
const EXPIRE = new Date("2026-01-02T00:00:00.000Z");

describe("idempotence", () => {
  it("accepte une cle opaque bornee et refuse les valeurs douteuses", () => {
    expect(isIdempotencyKey("commande-1234")).toBe(true);
    expect(isIdempotencyKey("court")).toBe(false);
    expect(isIdempotencyKey("a".repeat(129))).toBe(false);
    expect(isIdempotencyKey("cle avec espace")).toBe(false);
    expect(isIdempotencyKey("cle/../x")).toBe(false);
  });

  it("lie l empreinte a la portee et au secret", () => {
    const base = hashIdempotencyKey("commande-1234", PEPPER, "devis:public");
    expect(base).toHaveLength(64);
    expect(hashIdempotencyKey("commande-1234", PEPPER, "devis:public")).toBe(base);
    expect(hashIdempotencyKey("commande-1234", PEPPER, "autre:portee")).not.toBe(base);
    expect(hashIdempotencyKey("commande-1234", "q".repeat(32), "devis:public")).not.toBe(base);
  });

  it("reserve une cle, signale le traitement en cours puis rejoue la reponse", async () => {
    const store = new MemoryIdempotencyStore();
    const input = {
      keyHash: "a".repeat(64),
      scope: "devis:public",
      now: MAINTENANT,
      expiresAt: EXPIRE,
    };
    await expect(store.reserve(input)).resolves.toEqual({ state: "new" });
    await expect(store.reserve(input)).resolves.toEqual({ state: "in_progress" });

    await store.complete(
      input.keyHash,
      { status: 201, body: { reference: "DV-1" } },
      input.expiresAt
    );
    await expect(store.reserve(input)).resolves.toEqual({
      state: "replay",
      response: { status: 201, body: { reference: "DV-1" } },
    });
  });

  it("libere une reservation en echec et autorise une nouvelle tentative", async () => {
    const store = new MemoryIdempotencyStore();
    const input = {
      keyHash: "b".repeat(64),
      scope: "devis:public",
      now: MAINTENANT,
      expiresAt: EXPIRE,
    };
    await store.reserve(input);
    await store.release(input.keyHash, input.expiresAt);
    await expect(store.reserve(input)).resolves.toEqual({ state: "new" });
  });

  it("n ecrase pas une nouvelle reservation apres expiration", async () => {
    const store = new MemoryIdempotencyStore();
    const ancienne = {
      keyHash: "d".repeat(64),
      scope: "devis:public",
      now: MAINTENANT,
      expiresAt: EXPIRE,
    };
    await store.reserve(ancienne);

    const nouvelle = {
      ...ancienne,
      now: new Date("2026-01-03T00:00:00.000Z"),
      expiresAt: new Date("2026-01-04T00:00:00.000Z"),
    };
    await expect(store.reserve(nouvelle)).resolves.toEqual({ state: "new" });

    // L ancien traitement termine apres l expiration : sa reponse ne doit pas
    // remplacer la reservation de la nouvelle requete.
    await store.complete(
      ancienne.keyHash,
      { status: 201, body: { reference: "ANCIENNE" } },
      ancienne.expiresAt
    );
    await store.release(ancienne.keyHash, ancienne.expiresAt);
    await expect(store.reserve(nouvelle)).resolves.toEqual({ state: "in_progress" });
  });

  it("reutilise une cle expiree", async () => {
    const store = new MemoryIdempotencyStore();
    const input = {
      keyHash: "c".repeat(64),
      scope: "devis:public",
      now: MAINTENANT,
      expiresAt: EXPIRE,
    };
    await store.reserve(input);
    await expect(
      store.reserve({ ...input, now: new Date("2026-01-03T00:00:00.000Z") })
    ).resolves.toEqual({ state: "new" });
  });
});

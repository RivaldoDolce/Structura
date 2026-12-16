import { describe, expect, it } from "vitest";

import { MemoryRateStore, RateLimiter, rateLimitHeaders } from "../rate-limit";

const OPTIONS = { max: 3, windowMs: 60_000 };

describe("limitation de debit", () => {
  it("autorise la limite puis refuse", async () => {
    const maintenant = 0;
    const limiteur = new RateLimiter(new MemoryRateStore(), () => maintenant);
    for (let index = 0; index < OPTIONS.max; index += 1) {
      const decision = await limiteur.consume("cle-a", OPTIONS);
      expect(decision.allowed).toBe(true);
      expect(decision.remaining).toBe(OPTIONS.max - index - 1);
    }
    const refus = await limiteur.consume("cle-a", OPTIONS);
    expect(refus.allowed).toBe(false);
    expect(refus.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("libere la fenetre apres expiration", async () => {
    let maintenant = 0;
    const limiteur = new RateLimiter(new MemoryRateStore(), () => maintenant);
    await limiteur.consume("cle-b", OPTIONS);
    maintenant = OPTIONS.windowMs;
    const decision = await limiteur.consume("cle-b", OPTIONS);
    expect(decision.allowed).toBe(true);
    expect(decision.remaining).toBe(OPTIONS.max - 1);
  });

  it("isole les cles", async () => {
    const limiteur = new RateLimiter(new MemoryRateStore());
    await limiteur.consume("ip-1", OPTIONS);
    await limiteur.consume("ip-1", OPTIONS);
    const autre = await limiteur.consume("ip-2", OPTIONS);
    expect(autre.allowed).toBe(true);
    expect(autre.remaining).toBe(OPTIONS.max - 1);
  });

  it("refuse par securite si le magasin tombe", async () => {
    const magasin = {
      hit: async () => {
        throw new Error("magasin indisponible");
      },
    };
    const limiteur = new RateLimiter(magasin);
    const decision = await limiteur.consume("cle-c", OPTIONS);
    expect(decision.allowed).toBe(false);
    expect(decision.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("produit les en-tetes normalises", async () => {
    const maintenant = 0;
    const limiteur = new RateLimiter(new MemoryRateStore(), () => maintenant);
    const decision = await limiteur.consume("cle-d", { max: 1, windowMs: 1_000 });
    const entetes = rateLimitHeaders(decision);
    expect(entetes["RateLimit-Limit"]).toBe("1");
    expect(entetes["RateLimit-Remaining"]).toBe("0");
    expect(entetes["RateLimit-Reset"]).toBe("1");
  });
});

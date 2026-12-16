import { describe, expect, it, vi } from "vitest";

import { UpstashRateStore } from "../upstash-rate-store";

function reponse(corps: unknown, status = 200): Response {
  return new Response(JSON.stringify(corps), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("magasin de limitation Upstash", () => {
  it("lit le compteur et la duree de vie renvoyes par Redis", async () => {
    const fetchImpl = vi.fn(async () => reponse({ result: [3, 42_000] }));
    const store = new UpstashRateStore({
      url: "https://redis.example.test/",
      token: "jeton",
      fetchImpl,
    });

    const compteur = await store.hit("cle", 60_000, 1_000);
    expect(compteur).toEqual({ count: 3, resetAt: 43_000 });
    expect(fetchImpl).toHaveBeenCalledWith(
      "https://redis.example.test/eval",
      expect.objectContaining({ method: "POST" })
    );
  });

  it("remplace une expiration absente par la fenetre demandee", async () => {
    const fetchImpl = vi.fn(async () => reponse({ result: [1, -1] }));
    const store = new UpstashRateStore({ url: "https://redis.test", token: "t", fetchImpl });
    await expect(store.hit("cle", 30_000, 5_000)).resolves.toEqual({
      count: 1,
      resetAt: 35_000,
    });
  });

  it("repare une cle Redis sans expiration", async () => {
    const fetchImpl = vi.fn(async (_url: string, _init?: RequestInit) =>
      reponse({ result: [1, -1] })
    );
    const store = new UpstashRateStore({ url: "https://redis.test", token: "t", fetchImpl });
    await store.hit("cle", 30_000, 0);

    const corps = JSON.parse(String(fetchImpl.mock.calls[0][1]?.body)) as { script: string };
    expect(corps.script).toContain("if ttl < 0 then");
    expect(corps.script).toContain("redis.call('PEXPIRE'");
  });

  it("echoue si le magasin repond mal, pour laisser la limitation fermer l acces", async () => {
    const fetchImpl = vi.fn(async () => reponse({ result: "invalide" }));
    const store = new UpstashRateStore({ url: "https://redis.test", token: "t", fetchImpl });
    await expect(store.hit("cle", 30_000, 0)).rejects.toThrow("invalide");
  });

  it("echoue sur une reponse HTTP en erreur", async () => {
    const fetchImpl = vi.fn(async () => reponse({ error: "panne" }, 503));
    const store = new UpstashRateStore({ url: "https://redis.test", token: "t", fetchImpl });
    await expect(store.hit("cle", 30_000, 0)).rejects.toThrow("indisponible");
  });
});

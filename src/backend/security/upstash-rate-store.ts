import type { RateCounter, RateStore } from "./rate-limit";

const SCRIPT = [
  "local courant = redis.call('INCR', KEYS[1])",
  "if courant == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
  "local ttl = redis.call('PTTL', KEYS[1])",
  "if ttl < 0 then",
  "  redis.call('PEXPIRE', KEYS[1], ARGV[1])",
  "  ttl = tonumber(ARGV[1])",
  "end",
  "return {courant, ttl}",
].join("\n");

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface UpstashRateStoreOptions {
  url: string;
  token: string;
  fetchImpl?: FetchLike;
  timeoutMs?: number;
}

/**
 * Magasin partage pour les deploiements multi-instances. Le script Lua rend
 * l incrementation et la pose de l expiration atomiques.
 */
export class UpstashRateStore implements RateStore {
  private readonly fetchImpl: FetchLike;
  private readonly timeoutMs: number;

  constructor(private readonly options: UpstashRateStoreOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 1500;
  }

  async hit(key: string, windowMs: number, now: number): Promise<RateCounter> {
    const reponse = await this.fetchImpl(this.options.url.replace(/\/$/, "") + "/eval", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + this.options.token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        script: SCRIPT,
        keys: ["ratelimit:" + key],
        args: [String(windowMs)],
      }),
      redirect: "error",
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (!reponse.ok) {
      throw new Error("Magasin de limitation indisponible.");
    }
    const donnees = (await reponse.json()) as { result?: unknown };
    const resultat = donnees.result;
    if (
      !Array.isArray(resultat) ||
      resultat.length < 2 ||
      typeof resultat[0] !== "number" ||
      typeof resultat[1] !== "number"
    ) {
      throw new Error("Reponse du magasin de limitation invalide.");
    }
    const ttl = resultat[1] > 0 ? resultat[1] : windowMs;
    return { count: resultat[0], resetAt: now + ttl };
  }
}

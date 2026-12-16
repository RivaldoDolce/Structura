export interface RateCounter {
  count: number;
  resetAt: number;
}

export interface RateStore {
  hit(key: string, windowMs: number, now: number): Promise<RateCounter>;
}

export interface RateLimitOptions {
  max: number;
  windowMs: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  resetAfterSeconds: number;
  retryAfterSeconds: number;
}

const MAX_ENTRIES = 10_000;

/**
 * Magasin memoire utilise en developpement et pour les tests. Il borne sa
 * taille pour qu une attaque par cles aleatoires ne fasse pas croitre la
 * memoire sans limite. En production multi-instances, un magasin partage
 * (Redis) doit etre branche a la place.
 */
export class MemoryRateStore implements RateStore {
  private readonly entries = new Map<string, RateCounter>();

  constructor(private readonly maxEntries: number = MAX_ENTRIES) {}

  async hit(key: string, windowMs: number, now: number): Promise<RateCounter> {
    const courant = this.entries.get(key);
    if (!courant || courant.resetAt <= now) {
      if (this.entries.size >= this.maxEntries) {
        this.purge(now);
      }
      const entree = { count: 1, resetAt: now + windowMs };
      this.entries.set(key, entree);
      return { ...entree };
    }
    courant.count += 1;
    return { ...courant };
  }

  private purge(now: number): void {
    for (const [cle, entree] of this.entries) {
      if (entree.resetAt <= now) {
        this.entries.delete(cle);
      }
    }
    while (this.entries.size >= this.maxEntries) {
      const premiere = this.entries.keys().next().value;
      if (typeof premiere !== "string") {
        break;
      }
      this.entries.delete(premiere);
    }
  }
}

export class RateLimiter {
  constructor(
    private readonly store: RateStore,
    private readonly now: () => number = Date.now
  ) {}

  async consume(key: string, options: RateLimitOptions): Promise<RateLimitDecision> {
    const maintenant = this.now();
    const max = Math.max(1, Math.floor(options.max));
    const fenetre = Math.max(1, Math.floor(options.windowMs));

    try {
      const compteur = await this.store.hit(key, fenetre, maintenant);
      const restant = Math.max(0, max - compteur.count);
      return {
        allowed: compteur.count <= max,
        limit: max,
        remaining: restant,
        resetAt: compteur.resetAt,
        resetAfterSeconds: Math.max(0, Math.ceil((compteur.resetAt - maintenant) / 1000)),
        retryAfterSeconds: Math.max(1, Math.ceil((compteur.resetAt - maintenant) / 1000)),
      };
    } catch {
      // Panne du magasin : refus par defaut, jamais de passage silencieux.
      return {
        allowed: false,
        limit: max,
        remaining: 0,
        resetAt: maintenant + fenetre,
        resetAfterSeconds: Math.ceil(fenetre / 1000),
        retryAfterSeconds: Math.max(1, Math.ceil(fenetre / 1000)),
      };
    }
  }
}

export function rateLimitHeaders(decision: RateLimitDecision): Record<string, string> {
  const entetes: Record<string, string> = {
    "RateLimit-Limit": String(decision.limit),
    "RateLimit-Remaining": String(decision.remaining),
    "RateLimit-Reset": String(decision.resetAfterSeconds),
  };
  if (!decision.allowed) {
    entetes["Retry-After"] = String(decision.retryAfterSeconds);
  }
  return entetes;
}

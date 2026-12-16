import { createHmac } from "node:crypto";

const LONGUEUR_MIN = 8;
const LONGUEUR_MAX = 128;
const MOTIF = /^[A-Za-z0-9._:-]+$/;
const MAX_ENTREES = 10_000;

export interface IdempotencyResponse {
  status: number;
  body: unknown;
}

export type IdempotencyReservation =
  { state: "new" } | { state: "replay"; response: IdempotencyResponse } | { state: "in_progress" };

export interface IdempotencyStore {
  reserve(input: {
    keyHash: string;
    scope: string;
    now: Date;
    expiresAt: Date;
  }): Promise<IdempotencyReservation>;
  /** La date d expiration identifie la reservation : une nouvelle tentative
   * apres expiration ne peut pas etre ecrasee par l ancien traitement. */
  complete(keyHash: string, response: IdempotencyResponse, reservedUntil: Date): Promise<void>;
  release(keyHash: string, reservedUntil: Date): Promise<void>;
}

/** La cle vient du client : format opaque, borne, sans separateur de chemin. */
export function isIdempotencyKey(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= LONGUEUR_MIN &&
    value.length <= LONGUEUR_MAX &&
    MOTIF.test(value)
  );
}

/** L empreinte lie la cle, la portee et le secret du deploiement. */
export function hashIdempotencyKey(key: string, pepper: string, scope: string): string {
  return createHmac("sha256", pepper)
    .update("idempotence\n" + scope + "\n" + key)
    .digest("hex");
}

interface Entree {
  scope: string;
  response: IdempotencyResponse | null;
  expiresAt: Date;
}

/**
 * Magasin memoire pour un deploiement mono-instance et pour les tests. En
 * production multi-instances, le magasin Prisma partage la reservation.
 */
export class MemoryIdempotencyStore implements IdempotencyStore {
  private readonly entrees = new Map<string, Entree>();

  async reserve(input: {
    keyHash: string;
    scope: string;
    now: Date;
    expiresAt: Date;
  }): Promise<IdempotencyReservation> {
    const existante = this.entrees.get(input.keyHash);
    if (existante && existante.expiresAt.getTime() > input.now.getTime()) {
      if (existante.scope !== input.scope) {
        return { state: "in_progress" };
      }
      return existante.response
        ? { state: "replay", response: existante.response }
        : { state: "in_progress" };
    }

    if (this.entrees.size >= MAX_ENTREES && !existante) {
      this.evincer(input.now);
    }
    this.entrees.set(input.keyHash, {
      scope: input.scope,
      response: null,
      expiresAt: input.expiresAt,
    });
    return { state: "new" };
  }

  async complete(
    keyHash: string,
    response: IdempotencyResponse,
    reservedUntil: Date
  ): Promise<void> {
    const entree = this.entrees.get(keyHash);
    if (entree && entree.expiresAt.getTime() === reservedUntil.getTime()) {
      entree.response = response;
    }
  }

  async release(keyHash: string, reservedUntil: Date): Promise<void> {
    const entree = this.entrees.get(keyHash);
    if (entree && entree.expiresAt.getTime() === reservedUntil.getTime()) {
      this.entrees.delete(keyHash);
    }
  }

  private evincer(now: Date): void {
    for (const [cle, entree] of this.entrees) {
      if (entree.expiresAt.getTime() <= now.getTime()) {
        this.entrees.delete(cle);
      }
    }
    while (this.entrees.size >= MAX_ENTREES) {
      const plusAncienne = this.entrees.keys().next().value;
      if (plusAncienne === undefined) {
        return;
      }
      this.entrees.delete(plusAncienne);
    }
  }
}

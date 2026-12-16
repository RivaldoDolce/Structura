import { Prisma } from "@prisma/client";

import { db } from "@/backend/core/db";

import type { IdempotencyReservation, IdempotencyResponse, IdempotencyStore } from "./idempotency";

function lireReponse(valeur: Prisma.JsonValue | null): IdempotencyResponse | null {
  if (!valeur || typeof valeur !== "object" || Array.isArray(valeur)) {
    return null;
  }
  const enregistrement = valeur as Record<string, Prisma.JsonValue>;
  const status = enregistrement.status;
  if (typeof status !== "number" || status < 100 || status > 599) {
    return null;
  }
  if (!("body" in enregistrement)) {
    return null;
  }
  return { status, body: enregistrement.body };
}

/**
 * Reservation atomique partagee par toutes les instances. La contrainte
 * unique sur l empreinte garantit qu une seule requete detient la cle.
 */
export class PrismaIdempotencyStore implements IdempotencyStore {
  async reserve(input: {
    keyHash: string;
    scope: string;
    now: Date;
    expiresAt: Date;
  }): Promise<IdempotencyReservation> {
    try {
      await db.cleIdempotence.create({
        data: {
          empreinte: input.keyHash,
          portee: input.scope,
          expireLe: input.expiresAt,
          creeLe: input.now,
        },
      });
      return { state: "new" };
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
        throw error;
      }
    }

    const existante = await db.cleIdempotence.findUnique({
      where: { empreinte: input.keyHash },
    });
    if (!existante) {
      return { state: "in_progress" };
    }

    if (existante.expireLe.getTime() <= input.now.getTime()) {
      const remplacement = await db.cleIdempotence.updateMany({
        where: { empreinte: input.keyHash, expireLe: { lte: input.now } },
        data: {
          portee: input.scope,
          reponse: Prisma.DbNull,
          expireLe: input.expiresAt,
          creeLe: input.now,
        },
      });
      return remplacement.count === 1 ? { state: "new" } : { state: "in_progress" };
    }

    if (existante.portee !== input.scope) {
      return { state: "in_progress" };
    }
    const response = lireReponse(existante.reponse);
    return response ? { state: "replay", response } : { state: "in_progress" };
  }

  async complete(
    keyHash: string,
    response: IdempotencyResponse,
    reservedUntil: Date
  ): Promise<void> {
    await db.cleIdempotence.updateMany({
      where: { empreinte: keyHash, expireLe: reservedUntil },
      data: { reponse: response as unknown as Prisma.InputJsonValue },
    });
  }

  async release(keyHash: string, reservedUntil: Date): Promise<void> {
    await db.cleIdempotence.deleteMany({
      where: { empreinte: keyHash, expireLe: reservedUntil },
    });
  }
}

import { Prisma } from "@prisma/client";

import { db } from "@/backend/core/db";

import type { TacheCreation, TacheRecord, TacheRepository } from "./service";

const SELECT = {
  id: true,
  chantierId: true,
  titre: true,
  description: true,
  statut: true,
  priorite: true,
  dateDebut: true,
  dateFin: true,
  montantFcfa: true,
  ordre: true,
} satisfies Prisma.TacheSelect;

type LigneTache = Prisma.TacheGetPayload<{ select: typeof SELECT }>;

/** Les montants Decimal sortent en chaîne exacte ; l'API porte des entiers. */
function versRecord(ligne: LigneTache): TacheRecord {
  return {
    id: ligne.id,
    chantierId: ligne.chantierId,
    titre: ligne.titre,
    description: ligne.description,
    statut: ligne.statut,
    priorite: ligne.priorite,
    dateDebut: ligne.dateDebut,
    dateFin: ligne.dateFin,
    montantFcfa: ligne.montantFcfa === null ? null : Number(ligne.montantFcfa),
    ordre: ligne.ordre,
  };
}

function decimal(montant: number | null | undefined): Prisma.Decimal | null {
  return montant === null || montant === undefined ? null : new Prisma.Decimal(montant);
}

export class PrismaTacheRepository implements TacheRepository {
  async listByChantier(chantierId: string): Promise<TacheRecord[]> {
    const lignes = await db.tache.findMany({
      where: { chantierId },
      select: SELECT,
      orderBy: [{ dateDebut: "asc" }, { ordre: "asc" }, { creeLe: "asc" }],
    });
    return lignes.map(versRecord);
  }

  async find(tacheId: string): Promise<TacheRecord | null> {
    const ligne = await db.tache.findUnique({ where: { id: tacheId }, select: SELECT });
    return ligne ? versRecord(ligne) : null;
  }

  async create(input: TacheCreation): Promise<TacheRecord> {
    const ligne = await db.tache.create({
      data: {
        chantierId: input.chantierId,
        titre: input.titre,
        description: input.description,
        priorite: input.priorite as never,
        dateDebut: input.dateDebut,
        dateFin: input.dateFin,
        montantFcfa: decimal(input.montantFcfa),
      },
      select: SELECT,
    });
    return versRecord(ligne);
  }

  async update(tacheId: string, modifications: Partial<TacheRecord>): Promise<TacheRecord> {
    const ligne = await db.tache.update({
      where: { id: tacheId },
      data: {
        ...(modifications.titre !== undefined ? { titre: modifications.titre } : {}),
        ...(modifications.description !== undefined
          ? { description: modifications.description }
          : {}),
        ...(modifications.priorite !== undefined
          ? { priorite: modifications.priorite as never }
          : {}),
        ...(modifications.dateDebut !== undefined ? { dateDebut: modifications.dateDebut } : {}),
        ...(modifications.dateFin !== undefined ? { dateFin: modifications.dateFin } : {}),
        ...(modifications.montantFcfa !== undefined
          ? { montantFcfa: decimal(modifications.montantFcfa) }
          : {}),
      },
      select: SELECT,
    });
    return versRecord(ligne);
  }

  async delete(tacheId: string): Promise<boolean> {
    const supprime = await db.tache.deleteMany({ where: { id: tacheId } });
    return supprime.count > 0;
  }

  async chantierExiste(chantierId: string): Promise<boolean> {
    const total = await db.chantier.count({ where: { id: chantierId } });
    return total > 0;
  }

  async clientDuChantier(chantierId: string): Promise<string | null> {
    const ligne = await db.chantier.findUnique({
      where: { id: chantierId },
      select: { userId: true },
    });
    return ligne?.userId ?? null;
  }

  async isAssigned(chantierId: string, chefProjetId: string): Promise<boolean> {
    const total = await db.attributionChantier.count({
      where: { chantierId, chefProjetId, active: true },
    });
    return total > 0;
  }
}

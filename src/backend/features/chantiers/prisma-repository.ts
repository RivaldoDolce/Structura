import { Prisma } from "@prisma/client";

import { db } from "@/backend/core/db";
import { ApiError } from "@/backend/core/errors";
import { isUuid } from "@/backend/core/validation";
import { isBackendRole } from "@/backend/security/permissions";

import type { ChantierRecord, ChantierRepository } from "./service";

const SELECT = {
  id: true,
  reference: true,
  titre: true,
  localisation: true,
  phaseActuelle: true,
  pourcentageAvancement: true,
  dateDebut: true,
  dateFinPrevue: true,
  userId: true,
} satisfies Prisma.ChantierSelect;

type LigneChantier = Prisma.ChantierGetPayload<{ select: typeof SELECT }>;

function versRecord(ligne: LigneChantier): ChantierRecord {
  return {
    id: ligne.id,
    reference: ligne.reference,
    titre: ligne.titre,
    localisation: ligne.localisation,
    phaseActuelle: ligne.phaseActuelle,
    pourcentageAvancement: ligne.pourcentageAvancement,
    dateDebut: ligne.dateDebut,
    dateFinPrevue: ligne.dateFinPrevue,
    clientId: ligne.userId,
  };
}

function page(items: LigneChantier[], total: number) {
  return { items: items.map(versRecord), total };
}

/**
 * Serialise les mutations d un chantier (attribution, revocation, avancement).
 * Sans ce verrou, deux transactions concurrentes peuvent chacune desactiver les
 * autres lignes sans voir celle que l autre est en train de creer, ou modifier
 * un chantier apres la revocation de son chef.
 */
async function verrouillerChantier(
  transaction: Prisma.TransactionClient,
  projectId: string
): Promise<void> {
  await transaction.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${"attribution:" + projectId}, 0))`;
}

export class PrismaChantierRepository implements ChantierRepository {
  async listByClient(input: { clientId: string; offset: number; limit: number }) {
    const [items, total] = await db.$transaction([
      db.chantier.findMany({
        where: { userId: input.clientId },
        select: SELECT,
        orderBy: { creeLe: "desc" },
        skip: input.offset,
        take: input.limit,
      }),
      db.chantier.count({ where: { userId: input.clientId } }),
    ]);
    return page(items, total);
  }

  async listByChef(input: { chefProjetId: string; offset: number; limit: number }) {
    const where: Prisma.ChantierWhereInput = {
      attributions: { some: { chefProjetId: input.chefProjetId, active: true } },
    };
    const [items, total] = await db.$transaction([
      db.chantier.findMany({
        where,
        select: SELECT,
        orderBy: { creeLe: "desc" },
        skip: input.offset,
        take: input.limit,
      }),
      db.chantier.count({ where }),
    ]);
    return page(items, total);
  }

  async listAll(input: { offset: number; limit: number }) {
    const [items, total] = await db.$transaction([
      db.chantier.findMany({
        select: SELECT,
        orderBy: { creeLe: "desc" },
        skip: input.offset,
        take: input.limit,
      }),
      db.chantier.count(),
    ]);
    return page(items, total);
  }

  async findById(id: string): Promise<ChantierRecord | null> {
    if (!isUuid(id)) {
      return null;
    }
    const ligne = await db.chantier.findUnique({ where: { id }, select: SELECT });
    return ligne ? versRecord(ligne) : null;
  }

  async isAssigned(projectId: string, chefProjetId: string): Promise<boolean> {
    if (!isUuid(projectId) || !isUuid(chefProjetId)) {
      return false;
    }
    const nombre = await db.attributionChantier.count({
      where: { chantierId: projectId, chefProjetId, active: true },
    });
    return nombre > 0;
  }

  async updateProgress(input: {
    id: string;
    pourcentageAvancement: number;
    phaseActuelle: ChantierRecord["phaseActuelle"];
    updatedAt: Date;
    requiredChefId: string | null;
  }): Promise<ChantierRecord> {
    try {
      return await db.$transaction(async (transaction) => {
        // Le meme verrou que l attribution serialise la verification de portee
        // et l ecriture : une revocation concurrente ne peut pas se glisser
        // entre le controle et la mise a jour.
        await verrouillerChantier(transaction, input.id);
        if (input.requiredChefId) {
          const actif = await transaction.attributionChantier.count({
            where: {
              chantierId: input.id,
              chefProjetId: input.requiredChefId,
              active: true,
            },
          });
          if (actif === 0) {
            throw new ApiError(
              "FORBIDDEN",
              "Ce chantier ne fait pas partie de votre périmètre.",
              403
            );
          }
        }
        const ligne = await transaction.chantier.update({
          where: { id: input.id },
          data: {
            pourcentageAvancement: input.pourcentageAvancement,
            phaseActuelle: input.phaseActuelle,
            misAJourLe: input.updatedAt,
          },
          select: SELECT,
        });
        return versRecord(ligne);
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new ApiError("INTROUVABLE", "Chantier introuvable.", 404);
      }
      throw error;
    }
  }

  async findUser(id: string) {
    if (!isUuid(id)) {
      return null;
    }
    const utilisateur = await db.user.findUnique({
      where: { id },
      select: { id: true, role: true, actif: true, supprimeLe: true },
    });
    if (!utilisateur || !isBackendRole(utilisateur.role)) {
      return null;
    }
    return {
      id: utilisateur.id,
      role: utilisateur.role,
      active: utilisateur.actif && !utilisateur.supprimeLe,
    };
  }

  async revoke(input: { projectId: string; chefProjetId: string; at: Date }): Promise<boolean> {
    if (!isUuid(input.projectId) || !isUuid(input.chefProjetId)) {
      return false;
    }
    return db.$transaction(async (transaction) => {
      await verrouillerChantier(transaction, input.projectId);
      const resultat = await transaction.attributionChantier.updateMany({
        where: { chantierId: input.projectId, chefProjetId: input.chefProjetId, active: true },
        data: { active: false, revoqueeLe: input.at, cleActive: null },
      });
      return resultat.count > 0;
    });
  }

  async assign(input: {
    projectId: string;
    chefProjetId: string;
    actorId: string;
    at: Date;
  }): Promise<void> {
    await db.$transaction(async (transaction) => {
      await verrouillerChantier(transaction, input.projectId);
      // La cible peut avoir ete desactivee ou retrogradee entre le controle du
      // service et cette transaction : la verification est repetee sous verrou.
      const cible = await transaction.user.findUnique({
        where: { id: input.chefProjetId },
        select: { role: true, actif: true, supprimeLe: true },
      });
      if (!cible || cible.role !== "CHEF_DE_PROJET" || !cible.actif || cible.supprimeLe !== null) {
        throw new ApiError("VALIDATION", "La cible doit être un chef de projet actif.", 400);
      }
      await transaction.attributionChantier.updateMany({
        where: {
          chantierId: input.projectId,
          active: true,
          chefProjetId: { not: input.chefProjetId },
        },
        data: { active: false, revoqueeLe: input.at, cleActive: null },
      });

      await transaction.attributionChantier.upsert({
        where: {
          chantierId_chefProjetId: {
            chantierId: input.projectId,
            chefProjetId: input.chefProjetId,
          },
        },
        create: {
          chantierId: input.projectId,
          chefProjetId: input.chefProjetId,
          attribueParId: input.actorId,
          active: true,
          cleActive: input.projectId,
          creeLe: input.at,
        },
        update: {
          active: true,
          cleActive: input.projectId,
          attribueParId: input.actorId,
          revoqueeLe: null,
        },
      });
    });
  }
}

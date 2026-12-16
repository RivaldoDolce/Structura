import type { SuiviClientRepository } from "./service";

import { db } from "@/backend/core/db";

import type { StatutTache } from "@prisma/client";

const STATUTS_ACTIFS: StatutTache[] = ["A_FAIRE", "EN_ATTENTE"];

const SELECT_RESUME = {
  id: true,
  reference: true,
  titre: true,
  localisation: true,
  phaseActuelle: true,
  pourcentageAvancement: true,
  dateFinPrevue: true,
} as const;

const SELECT_TACHE = {
  id: true,
  titre: true,
  statut: true,
  dateDebut: true,
  montantFcfa: true,
} as const;

export class PrismaSuiviClientRepository implements SuiviClientRepository {
  async listerChantiers(userId: string) {
    return db.chantier.findMany({
      where: { userId },
      select: SELECT_RESUME,
      orderBy: { creeLe: "desc" },
    });
  }

  async chargerChantier(userId: string, chantierId: string) {
    const chantier = await db.chantier.findFirst({
      where: { id: chantierId, userId },
      select: {
        ...SELECT_RESUME,
        taches: { select: SELECT_TACHE, orderBy: [{ dateDebut: "asc" }, { ordre: "asc" }] },
      },
    });
    if (!chantier) {
      return null;
    }
    // Les Decimal Prisma sont convertis en nombres pour la couche présentation.
    return {
      ...chantier,
      taches: chantier.taches.map((tache) => ({
        ...tache,
        montantFcfa: tache.montantFcfa === null ? null : Number(tache.montantFcfa),
      })),
    };
  }

  async prochaineEcheance(chantierId: string) {
    const tache = await db.tache.findFirst({
      where: {
        chantierId,
        montantFcfa: { not: null },
        dateDebut: { gte: new Date() },
        statut: { in: STATUTS_ACTIFS },
      },
      select: { id: true, titre: true, montantFcfa: true, dateDebut: true },
      orderBy: { dateDebut: "asc" },
    });
    if (!tache || tache.montantFcfa === null || tache.dateDebut === null) {
      return null;
    }
    return {
      tacheId: tache.id,
      titre: tache.titre,
      montantFcfa: Number(tache.montantFcfa),
      dateDebut: tache.dateDebut,
    };
  }
}

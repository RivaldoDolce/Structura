import { Prisma } from "@prisma/client";

import { db } from "@/backend/core/db";
import type { TacheStatut } from "./types";

import type { NotificationCreation, NotificationRepository, TacheEcheance } from "./service";

/** Statuts éligibles à une échéance : une tâche close ne notifie plus. */
const STATUTS_ACTIFS: TacheStatut[] = ["A_FAIRE", "EN_ATTENTE"];

const SELECT_TACHE = {
  id: true,
  titre: true,
  montantFcfa: true,
  dateDebut: true,
  chantierId: true,
  chantier: { select: { titre: true, userId: true } },
} satisfies Prisma.TacheSelect;

type LigneEcheance = Prisma.TacheGetPayload<{ select: typeof SELECT_TACHE }>;

function versEcheance(ligne: LigneEcheance): TacheEcheance | null {
  if (ligne.montantFcfa === null || ligne.dateDebut === null) {
    // Défense en profondeur : la requête filtre déjà, mais une ligne incohérente
    // ne doit jamais produire une notification vide.
    return null;
  }
  return {
    tacheId: ligne.id,
    titre: ligne.titre,
    montantFcfa: Number(ligne.montantFcfa),
    dateDebut: ligne.dateDebut,
    chantierId: ligne.chantierId,
    chantierTitre: ligne.chantier.titre,
    clientId: ligne.chantier.userId,
  };
}

export class PrismaNotificationRepository implements NotificationRepository {
  async tachesPaiementAvenir(input: { de: Date; a: Date }): Promise<TacheEcheance[]> {
    const lignes = await db.tache.findMany({
      where: {
        montantFcfa: { not: null },
        dateDebut: { gte: input.de, lt: input.a },
        statut: { in: STATUTS_ACTIFS },
      },
      select: SELECT_TACHE,
      orderBy: { dateDebut: "asc" },
      // Borne défensive : un cron ne peut pas exploser en mille notifications.
      take: 200,
    });
    return lignes
      .map(versEcheance)
      .filter((echeance): echeance is TacheEcheance => echeance !== null);
  }

  async existeNotificationTache(tacheId: string): Promise<boolean> {
    const total = await db.notification.count({
      where: { type: "PAIEMENT_TACHE", metadata: { path: ["tacheId"], equals: tacheId } },
    });
    return total > 0;
  }

  async creer(input: NotificationCreation): Promise<void> {
    await db.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        titre: input.titre,
        message: input.message,
        lien: input.lien,
        metadata: (input.metadata as unknown as Prisma.InputJsonValue) ?? Prisma.JsonNull,
      },
      select: { id: true },
    });
  }
}

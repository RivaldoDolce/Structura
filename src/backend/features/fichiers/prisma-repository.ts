import { db } from "@/backend/core/db";

import type { FichierRepository, FichierRecord } from "./service";

export class PrismaFichierRepository implements FichierRepository {
  async creer(input: {
    nomOriginal: string;
    cheminStocke: string;
    mime: string;
    taille: number;
  }): Promise<FichierRecord> {
    const ligne = await db.fichierDevis.create({
      data: {
        nomOriginal: input.nomOriginal,
        cheminStocke: input.cheminStocke,
        mime: input.mime,
        taille: input.taille,
      },
      select: {
        id: true,
        nomOriginal: true,
        cheminStocke: true,
        mime: true,
        taille: true,
      },
    });
    return ligne;
  }

  async lierAuDevis(input: { devisId: string; ids: string[]; depuis: Date }): Promise<number> {
    const resultat = await db.fichierDevis.updateMany({
      where: {
        id: { in: input.ids },
        devisId: null,
        creeLe: { gte: input.depuis },
      },
      data: { devisId: input.devisId },
    });
    return resultat.count;
  }

  async compterParDevis(devisId: string): Promise<number> {
    return db.fichierDevis.count({ where: { devisId } });
  }
}

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    // Aucun journal Prisma : meme les erreurs peuvent contenir des parametres
    // de requete, donc des donnees personnelles envoyees par les clients.
    log: [],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;

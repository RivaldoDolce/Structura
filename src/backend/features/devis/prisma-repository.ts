import { Prisma } from "@prisma/client";

import { db } from "@/backend/core/db";

import { QuoteReferenceConflict, type QuoteRepository } from "./service";

/**
 * Ecriture transactionnelle : le devis, le lead et le jeton de reclamation
 * sont crees ensemble ou pas du tout. Une collision de reference est traduite
 * en erreur metier pour permettre une nouvelle tentative.
 */
export class PrismaQuoteRepository implements QuoteRepository {
  async create(input: Parameters<QuoteRepository["create"]>[0]): Promise<{ id: string }> {
    try {
      return await db.$transaction(async (transaction) => {
        const devis = await transaction.devis.create({
          data: {
            reference: input.reference,
            type: input.request.type,
            nom: input.request.nom,
            email: input.request.email ?? null,
            telephone: input.request.telephone ?? null,
            description: input.request.description ?? null,
            superficieM2: input.request.superficieM2 ?? null,
            nbNiveaux: input.request.nbNiveaux ?? null,
            details: input.request.details ?? undefined,
            expiresLe: input.expiresAt,
          },
          select: { id: true },
        });

        await transaction.lead.create({
          data: {
            nom: input.request.nom,
            email: input.request.email ?? null,
            telephone: input.request.telephone ?? null,
            source: "SITE_WEB",
            statut: "NOUVEAU",
          },
        });

        await transaction.jetonReclamationDevis.create({
          data: {
            devisId: devis.id,
            empreinte: input.claim.tokenHash,
            expireLe: input.claim.expiresAt,
          },
        });

        return { id: devis.id };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const cible = Array.isArray(error.meta?.target)
          ? error.meta.target.join(",")
          : String(error.meta?.target ?? "");
        if (cible.includes("reference")) {
          throw new QuoteReferenceConflict();
        }
      }
      throw error;
    }
  }
}

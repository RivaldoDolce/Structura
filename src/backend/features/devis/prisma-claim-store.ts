import { db } from "@/backend/core/db";

import type { ClaimResult, ClaimStore } from "@/backend/security/tokens";

/** Erreur interne : elle force le rollback du jeton si le devis change de main. */
class ClaimAttachmentConflict extends Error {}

/**
 * Consommation transactionnelle d un jeton de réclamation. La mise à jour du
 * jeton est conditionnée par son empreinte, son état inutilisé et sa date
 * d expiration : deux comptes concurrents ne peuvent pas le consommer. Le
 * devis n est rattaché qu après cette réservation, dans la même transaction.
 */
export class PrismaClaimStore implements ClaimStore {
  async consume(tokenHash: string, profileId: string, now: Date): Promise<ClaimResult> {
    try {
      return await db.$transaction(async (transaction) => {
        const jeton = await transaction.jetonReclamationDevis.findUnique({
          where: { empreinte: tokenHash },
          select: {
            id: true,
            devisId: true,
            expireLe: true,
            utiliseLe: true,
            utiliseParId: true,
            devis: { select: { userId: true } },
          },
        });

        if (!jeton) {
          return { status: "unknown", devisId: null };
        }
        if (jeton.utiliseLe) {
          // Un jeton marque comme consomme ne suffit pas : le devis doit aussi
          // appartenir au meme compte. Toute incoherence reste un refus opaque.
          if (jeton.utiliseParId === profileId) {
            return jeton.devis.userId === profileId
              ? { status: "linked", devisId: jeton.devisId }
              : { status: "conflict", devisId: null };
          }
          return { status: "already_used", devisId: null };
        }
        if (jeton.expireLe.getTime() <= now.getTime()) {
          return { status: "expired", devisId: null };
        }
        if (jeton.devis.userId && jeton.devis.userId !== profileId) {
          return { status: "conflict", devisId: null };
        }

        const reservation = await transaction.jetonReclamationDevis.updateMany({
          where: {
            id: jeton.id,
            empreinte: tokenHash,
            utiliseLe: null,
            expireLe: { gt: now },
          },
          data: { utiliseLe: now, utiliseParId: profileId },
        });
        if (reservation.count !== 1) {
          return { status: "conflict", devisId: null };
        }

        if (!jeton.devis.userId) {
          const rattachement = await transaction.devis.updateMany({
            where: { id: jeton.devisId, userId: null },
            data: { userId: profileId },
          });
          // Le devis a pu être lié entre la lecture et l écriture : le rollback
          // libère le jeton au lieu de voler le devis à son nouveau propriétaire.
          if (rattachement.count !== 1) {
            throw new ClaimAttachmentConflict();
          }
        }

        return { status: "linked", devisId: jeton.devisId };
      });
    } catch (error) {
      if (error instanceof ClaimAttachmentConflict) {
        return { status: "conflict", devisId: null };
      }
      throw error;
    }
  }
}

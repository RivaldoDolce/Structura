import { Prisma } from "@prisma/client";

import type { AuditRecord, AuditStore } from "@/backend/audit/journal";
import { db } from "@/backend/core/db";
import { isUuid } from "@/backend/core/validation";

/**
 * L adresse IP n est jamais stockee en clair : la colonne `ip` recoit
 * uniquement l empreinte HMAC calculee par le journal.
 */
export class PrismaAuditStore implements AuditStore {
  async save(record: AuditRecord): Promise<void> {
    await db.auditLog.create({
      data: {
        userId: isUuid(record.actorId) ? record.actorId : null,
        action: record.action,
        entite: record.entity,
        entiteId: isUuid(record.entityId) ? record.entityId : null,
        nouveau: record.metadata ? (record.metadata as Prisma.InputJsonValue) : undefined,
        ip: record.ipHash,
        userAgent: record.userAgent,
        requestId: record.requestId,
        creeLe: record.createdAt,
      },
    });
  }
}

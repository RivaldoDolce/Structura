import { db } from "@/backend/core/db";
import { isUuid } from "@/backend/core/validation";
import type { ProfileStore } from "@/backend/http/route";
import { isBackendRole } from "@/backend/security/permissions";

/**
 * Le role et l etat du compte sont toujours relus en base apres verification du
 * jeton. Aucune valeur envoyee par le client ne participe a l autorisation.
 */
export class PrismaProfileStore implements ProfileStore {
  async load(id: string) {
    if (!isUuid(id)) {
      return null;
    }
    const utilisateur = await db.user.findUnique({
      where: { id },
      select: { id: true, role: true, actif: true, supprimeLe: true, emailVerifieLe: true },
    });
    if (!utilisateur || !isBackendRole(utilisateur.role)) {
      return null;
    }
    return {
      id: utilisateur.id,
      role: utilisateur.role,
      active: utilisateur.actif && !utilisateur.supprimeLe,
      emailVerified: utilisateur.emailVerifieLe !== null,
    };
  }
}

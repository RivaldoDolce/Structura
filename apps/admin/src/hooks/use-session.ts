import type { AdminRepository } from "@/repositories/admin-repository";
import type { SessionAdmin } from "@/schemas/admin";

import { useRessource } from "./use-ressource";
import type { EtatRessource } from "./use-ressource";

/**
 * Session courante du back-office.
 *
 * Le dépôt est reçu en paramètre — jamais importé par un écran — ce qui
 * laisse à l'application le soin de choisir l'implémentation (mock en
 * développement, HTTP en Phase 6) sans que le hook le sache. `tentative`
 * permet à l'écran de rejouer la lecture après un échec, sans reconstruire
 * le dépôt : le relancement doit ressembler à un rechargement de page.
 */
export function useSession(
  repository: AdminRepository,
  tentative: number
): EtatRessource<SessionAdmin> {
  return useRessource(() => repository.getSession(), [repository, tentative]);
}

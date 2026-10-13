import type { AdminRepository } from "@/repositories/admin-repository";
import type { TableauDeBord } from "@/schemas/admin";

import { useRessource } from "./use-ressource";
import type { EtatRessource } from "./use-ressource";

/**
 * Vue globale du tableau de bord.
 *
 * `tentative` permet à l'écran de rejouer la lecture après un échec : le
 * compteur change, la dépendance change, la requête repart sur le même
 * dépôt. Le dépôt en est lui-même une dépendance : le changer recharge
 * l'écran sans code supplémentaire.
 */
export function useDashboard(
  repository: AdminRepository,
  tentative: number
): EtatRessource<TableauDeBord> {
  return useRessource(() => repository.getDashboard(), [repository, tentative]);
}

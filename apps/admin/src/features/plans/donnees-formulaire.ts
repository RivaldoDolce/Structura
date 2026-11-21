import type { CapacitesPlans } from "./capacites";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { MediaAsset } from "@/schemas/media";

/**
 * Données du formulaire d'un plan.
 *
 * Seule la médiathèque est lue : un plan ne se rattache ni à une section ni à
 * un contenu, il se suffit à lui-même. La permission est respectée — sans
 * `media.read`, la liste reste vide et l'écran explique pourquoi plutôt que de
 * faire une requête vouée au 403.
 */
export interface DonneesFormulairePlan {
  medias: MediaAsset[];
}

export async function chargerDonneesFormulairePlan(
  depot: AdminRepository,
  capacites: CapacitesPlans
): Promise<DonneesFormulairePlan> {
  const medias = capacites.lireMedias ? await depot.listMedias() : [];
  return { medias };
}

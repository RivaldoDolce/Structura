import type { CapacitesEbenisterie } from "./capacites";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { MediaAsset } from "@/schemas/media";

/**
 * Données du formulaire d'un produit d'ébénisterie.
 *
 * Seule la médiathèque est lue : un produit se rattache à des images de
 * couverture et de galerie, il se suffit à lui-même. La permission est
 * respectée — sans `media.read`, la liste reste vide et l'écran explique
 * pourquoi plutôt que de faire une requête vouée au 403.
 */
export interface DonneesFormulaireProduit {
  medias: MediaAsset[];
}

export async function chargerDonneesFormulaireProduit(
  depot: AdminRepository,
  capacites: CapacitesEbenisterie
): Promise<DonneesFormulaireProduit> {
  const medias = capacites.lireMedias ? await depot.listMedias() : [];
  return { medias };
}
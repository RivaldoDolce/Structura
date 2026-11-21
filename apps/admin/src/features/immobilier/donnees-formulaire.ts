import type { CapacitesImmobilier } from "./capacites";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { MediaAsset } from "@/schemas/media";

export interface DonneesFormulaireBien {
  medias: MediaAsset[];
}

export async function chargerDonneesFormulaireBien(
  depot: AdminRepository,
  capacites: CapacitesImmobilier
): Promise<DonneesFormulaireBien> {
  const medias = capacites.lireMedias ? await depot.listMedias() : [];
  return { medias };
}

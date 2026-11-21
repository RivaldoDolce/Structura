import type { CapacitesDevis } from "./capacites";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Lead } from "@/schemas/leads";
import type { MediaAsset } from "@/schemas/media";

/**
 * Données nécessaires au formulaire de devis.
 *
 * Le PDF est choisi parmi les documents de la médiathèque ; le lead associé,
 * parmi les leads lisibles. Chaque lecture est conditionnée par sa permission :
 * demander une liste qu'on ne peut pas lire produirait un 403 en échange d'un
 * aller-retour, et le formulaire reste utile sans elle.
 */
export interface DonneesFormulaireDevis {
  medias: MediaAsset[];
  leads: Lead[];
}

export async function chargerDonneesFormulaireDevis(
  depot: AdminRepository,
  capacites: CapacitesDevis
): Promise<DonneesFormulaireDevis> {
  const [medias, leads] = await Promise.all([
    capacites.lireMedias ? depot.listMedias() : Promise.resolve([]),
    capacites.lireLeads ? depot.listLeads() : Promise.resolve([]),
  ]);

  return { medias, leads };
}

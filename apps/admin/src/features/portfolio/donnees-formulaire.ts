import { chargerReferences } from "@/features/references-editoriales";

import type { CapacitesPortfolio } from "./capacites";
import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Contenu } from "@/schemas/contenu";
import type { MediaAsset } from "@/schemas/media";

/**
 * Données du formulaire d'un projet.
 *
 * Le référentiel, la médiathèque et les contenus sont lus en parallèle : le
 * formulaire n'a qu'un état de chargement, et une liste déroulante ne peut pas
 * afficher une version différente de celle qui vient d'être chargée. Les
 * permissions sont respectées : sans `media.read`, la médiathèque reste vide
 * et l'écran explique pourquoi au lieu de faire une requête vouée au 403.
 */
export interface DonneesFormulaireProjet {
  references: ReferencesEditoriales;
  medias: MediaAsset[];
  contenus: Contenu[];
}

export async function chargerDonneesFormulaireProjet(
  depot: AdminRepository,
  capacites: CapacitesPortfolio
): Promise<DonneesFormulaireProjet> {
  const [references, medias, contenus] = await Promise.all([
    chargerReferences(depot),
    capacites.lireMedias ? depot.listMedias() : Promise.resolve([]),
    capacites.lireContenus ? depot.listContenus() : Promise.resolve([]),
  ]);

  return { references, medias, contenus };
}

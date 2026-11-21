import type { AdminRepository } from "@/repositories/admin-repository";
import type { MediaAsset } from "@/schemas/media";

import { chargerReferences } from "@/features/references-editoriales";

import type { ReferencesEditoriales } from "@/features/references-editoriales";

/**
 * Données communes aux deux formulaires de contenu.
 *
 * Le référentiel est indispensable ; la médiathèque ne l'est que si le rôle
 * peut la lire. Un rôle sans `media.read` ne doit pas provoquer un appel qu'il
 * se verrait refuser : la couverture est facultative, le formulaire continue
 * sans elle et explique pourquoi.
 */
export interface DonneesFormulaireContenu {
  references: ReferencesEditoriales;
  medias: MediaAsset[];
}

export async function chargerDonneesFormulaire(
  depot: AdminRepository,
  peutLireMedias: boolean
): Promise<DonneesFormulaireContenu> {
  const medias = peutLireMedias ? depot.listMedias() : Promise.resolve([]);
  const [references, mediasLus] = await Promise.all([chargerReferences(depot), medias]);

  return { references, medias: mediasLus };
}

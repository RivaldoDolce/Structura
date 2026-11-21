import { describe, expect, it } from "vitest";

import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { chargerDonneesFormulaire } from "../donnees-formulaire";

import type { MediaAsset } from "@/schemas/media";

/**
 * Les deux formulaires partagent le même chargement : sections, catégories,
 * puis médias seulement si le rôle peut les lire. Un appel refusé en amont
 * ferait échouer tout le formulaire pour une couverture facultative.
 */
describe("chargerDonneesFormulaire", () => {
  it("charge le référentiel et les médias quand le rôle peut les lire", async () => {
    const donnees = await chargerDonneesFormulaire(new MockAdminRepository(), true);

    expect(donnees.references.sections).toHaveLength(3);
    expect(donnees.references.categoriesParSection.size).toBe(3);
    expect(donnees.medias).toHaveLength(14);
  });

  it("n'appelle pas la médiathèque quand le rôle ne peut pas la lire", async () => {
    class DepotSansMedias extends MockAdminRepository {
      override async listMedias(): Promise<MediaAsset[]> {
        throw new Error("La médiathèque ne doit pas être lue.");
      }
    }

    const donnees = await chargerDonneesFormulaire(new DepotSansMedias(), false);

    expect(donnees.medias).toEqual([]);
    expect(donnees.references.sections).toHaveLength(3);
  });
});

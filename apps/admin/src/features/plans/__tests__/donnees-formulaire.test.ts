import { describe, expect, it } from "vitest";

import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { capacitesPlans } from "../capacites";
import { chargerDonneesFormulairePlan } from "../donnees-formulaire";

import type { CapacitesPlans } from "../capacites";

/**
 * Le formulaire ne lit que la médiathèque : aucune autre entité n'entre dans
 * un plan. Sans `media.read`, la liste reste vide au lieu de produire un 403
 * que l'écran ne saurait pas expliquer.
 */
describe("données du formulaire de plan", () => {
  it("lit la médiathèque quand le rôle y a droit", async () => {
    const depot = new MockAdminRepository();
    const donnees = await chargerDonneesFormulairePlan(depot, capacitesPlans("ADMIN"));

    expect(donnees.medias.length).toBeGreaterThan(0);
    expect(donnees.medias.some((media) => media.mimeType === "application/pdf")).toBe(true);
  });

  it("ne fait aucune lecture de médias sans la permission", async () => {
    const depot = new MockAdminRepository();
    const sansMedias: CapacitesPlans = { ...capacitesPlans("ADMIN"), lireMedias: false };

    await expect(chargerDonneesFormulairePlan(depot, sansMedias)).resolves.toEqual({
      medias: [],
    });
  });
});

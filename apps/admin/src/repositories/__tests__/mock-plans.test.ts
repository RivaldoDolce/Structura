import { describe, expect, it } from "vitest";

import { MockAdminRepository } from "../mock-admin-repository";

import type { Plan, SaisieCreationPlan, SaisiePlan } from "@/schemas/plan";

/**
 * Le catalogue à travers le contrat du dépôt.
 *
 * Les écrans ne connaissent que ces six méthodes : elles doivent porter les
 * mêmes règles que le magasin — validation, unicité de référence, refus typés,
 * usages des médias — sans que le dépôt les réécrive. Ce fichier vérifie la
 * traversée et le câblage des dépendances, pas la règle elle-même.
 */

const IMAGE_LIBRE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0a";
const IMAGE_VILLA = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07";
const DOCUMENT = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d";

function depot(): MockAdminRepository {
  return new MockAdminRepository();
}

function saisie(partiel: Partial<SaisieCreationPlan> = {}): SaisieCreationPlan {
  return {
    reference: "ST-TEST-CONTRAT",
    titre: "Villa de test",
    typeBatiment: "villa",
    prixFcfa: 2_500_000,
    superficieM2: 180,
    nbNiveaux: 2,
    nbChambres: 3,
    nbSallesDeBain: 2,
    description: "Un plan de démonstration pour vérifier le contrat du catalogue.",
    caracteristiques: ["Séjour traversant"],
    couvertureMediaId: IMAGE_LIBRE,
    fichierMediaId: DOCUMENT,
    galerie: [],
    ...partiel,
  };
}

function saisieDepuis(plan: Plan): SaisiePlan {
  return {
    titre: plan.titre,
    typeBatiment: plan.typeBatiment,
    prixFcfa: plan.prixFcfa,
    superficieM2: plan.superficieM2,
    nbNiveaux: plan.nbNiveaux,
    nbChambres: plan.nbChambres,
    nbSallesDeBain: plan.nbSallesDeBain,
    description: plan.description,
    caracteristiques: [...plan.caracteristiques],
    couvertureMediaId: plan.couvertureMediaId,
    fichierMediaId: plan.fichierMediaId,
    galerie: [...plan.galerie],
  };
}

describe("MockAdminRepository — plans", () => {
  it("liste les huit plans dans l'ordre de travail", async () => {
    const plans = await depot().listPlans();

    expect(plans).toHaveLength(8);
    expect(plans.map((plan) => plan.reference)).toEqual([
      "ST-VILLA-R1-PAD",
      "ST-R4-ODZA-20",
      "ST-DUPLEX-SIM",
      "ST-TERRAIN-NSIM",
      "ST-VILLA-R2-MFOU",
      "ST-IMM-R5-BASTOS",
      "ST-DUPLEX-AKON",
      "ST-TERRAIN-ODZA",
    ]);
  });

  it("crée un brouillon et met à jour les usages des médias", async () => {
    const repository = depot();
    const cree = await repository.createPlan(
      saisie({ couvertureMediaId: IMAGE_LIBRE, fichierMediaId: DOCUMENT })
    );

    expect(cree.statut).toBe("BROUILLON");
    expect(cree.nbVentes).toBe(0);

    const medias = await repository.listMedias();
    expect(medias.find((media) => media.id === IMAGE_LIBRE)?.nbUtilisations).toBe(1);
    expect(medias.find((media) => media.id === DOCUMENT)?.nbUtilisations).toBe(5);
  });

  it("refuse une référence déjà prise, en la nommant", async () => {
    const repository = depot();

    await expect(
      repository.createPlan(saisie({ reference: "ST-VILLA-R1-PAD" }))
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("refuse une image en fichier complet et un document en couverture", async () => {
    const repository = depot();

    await expect(
      repository.createPlan(saisie({ fichierMediaId: IMAGE_VILLA }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      repository.createPlan(saisie({ couvertureMediaId: DOCUMENT }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("publie un brouillon complet et le dépublie", async () => {
    const repository = depot();
    const brouillon = (await repository.listPlans()).find(
      (plan) => plan.reference === "ST-VILLA-R2-MFOU"
    );
    expect(brouillon).toBeDefined();

    const publie = await repository.publishPlan(brouillon!.id);
    expect(publie.statut).toBe("PUBLIE");
    expect(publie.publieLe).not.toBeNull();

    const depublie = await repository.unpublishPlan(brouillon!.id);
    expect(depublie.statut).toBe("BROUILLON");
    expect(depublie.publieLe).toBeNull();
  });

  it("conserve les usages après l'archivage d'un plan", async () => {
    const repository = depot();
    const cree = await repository.createPlan(saisie({ couvertureMediaId: IMAGE_LIBRE }));
    await repository.archivePlan(cree.id);

    const medias = await repository.listMedias();
    expect(medias.find((media) => media.id === IMAGE_LIBRE)?.nbUtilisations).toBe(1);
    await expect(repository.archiveMedia(IMAGE_LIBRE)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("ne réécrit ni la référence ni le statut à l'édition", async () => {
    const repository = depot();
    const plan = (await repository.listPlans())[0]!;

    const modifie = await repository.updatePlan(
      plan.id,
      saisieDepuis({ ...plan, titre: "Titre corrigé", prixFcfa: 9_900_000 })
    );

    expect(modifie.titre).toBe("Titre corrigé");
    expect(modifie.prixFcfa).toBe(9_900_000);
    expect(modifie.reference).toBe(plan.reference);
    expect(modifie.statut).toBe(plan.statut);
  });

  it("refuse un identifiant inconnu et un plan archivé", async () => {
    const repository = depot();
    const archive = (await repository.listPlans()).find((plan) => plan.statut === "ARCHIVE")!;

    await expect(
      repository.updatePlan(crypto.randomUUID(), saisieDepuis(archive))
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(repository.updatePlan(archive.id, saisieDepuis(archive))).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
});

import { describe, expect, it } from "vitest";

import { MockAdminRepository } from "../mock-admin-repository";

import type { ProjetPortfolio, SaisieProjetPortfolio } from "@/schemas/portfolio";

/**
 * Le portfolio à travers le contrat du dépôt.
 *
 * Les écrans ne connaissent que ces six méthodes : elles doivent porter les
 * mêmes règles que le magasin — validation des entrées, refus typés, usages
 * des médias — sans que le dépôt les réécrive. Ce fichier vérifie la traversée
 * et le câblage des dépendances, pas la règle elle-même.
 */

const INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const IMAGE_LIBRE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0a";
const IMAGE_CANNAGE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c09";
const CONTENU_ARCHIVE = "0c1e2d3a-0006-4b5c-8d9e-000000000006";

function depot(): MockAdminRepository {
  return new MockAdminRepository();
}

function saisie(partiel: Partial<SaisieProjetPortfolio> = {}): SaisieProjetPortfolio {
  return {
    titre: "Projet de test",
    slug: "projet-de-test",
    resume: "Un projet de démonstration pour vérifier le contrat du portfolio.",
    description: null,
    localisation: "Yaoundé",
    annee: 2026,
    surface: null,
    sectionId: INGENIERIE,
    categorieId: null,
    couvertureMediaId: IMAGE_LIBRE,
    galerie: [],
    contenusAssocies: [],
    ...partiel,
  };
}

function saisieDepuis(projet: ProjetPortfolio): SaisieProjetPortfolio {
  return {
    titre: projet.titre,
    slug: projet.slug,
    resume: projet.resume,
    description: projet.description,
    localisation: projet.localisation,
    annee: projet.annee,
    surface: projet.surface,
    sectionId: projet.sectionId,
    categorieId: projet.categorieId,
    couvertureMediaId: projet.couvertureMediaId,
    galerie: [...projet.galerie],
    contenusAssocies: [...projet.contenusAssocies],
  };
}

describe("MockAdminRepository — portfolio", () => {
  it("liste les huit projets dans l'ordre de travail", async () => {
    const projets = await depot().listProjetsPortfolio();

    expect(projets).toHaveLength(8);
    expect(projets.map((projet) => projet.slug)).toEqual([
      "villa-bastos",
      "duplex-simbock",
      "coulage-dalle-r2",
      "mobilier-bureau-padouk",
      "bibliotheque-ebene",
      "console-iroko",
      "chambre-bubinga",
      "atelier-faconnage",
    ]);
  });

  it("crée un brouillon et met à jour les usages des images", async () => {
    const repository = depot();
    const cree = await repository.createProjetPortfolio(
      saisie({ couvertureMediaId: IMAGE_LIBRE, galerie: [IMAGE_CANNAGE] })
    );

    expect(cree.statut).toBe("BROUILLON");

    const medias = await repository.listMedias();
    expect(medias.find((media) => media.id === IMAGE_LIBRE)?.nbUtilisations).toBe(1);
    expect(medias.find((media) => media.id === IMAGE_CANNAGE)?.nbUtilisations).toBe(3);
  });

  it("refuse d'archiver une image encore référencée par un projet", async () => {
    const repository = depot();
    await repository.createProjetPortfolio(saisie({ couvertureMediaId: IMAGE_LIBRE }));

    await expect(repository.archiveMedia(IMAGE_LIBRE)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("libère l'image quand elle est retirée, pas quand le projet est archivé", async () => {
    const repository = depot();
    const cree = await repository.createProjetPortfolio(
      saisie({ couvertureMediaId: IMAGE_LIBRE })
    );

    await repository.updateProjetPortfolio(
      cree.id,
      saisie({ couvertureMediaId: null, galerie: [] })
    );
    const medias = await repository.listMedias();
    expect(medias.find((media) => media.id === IMAGE_LIBRE)?.nbUtilisations).toBe(0);
    await expect(repository.archiveMedia(IMAGE_LIBRE)).resolves.toMatchObject({
      statut: "ARCHIVED",
    });
  });

  it("conserve l'usage d'une image après l'archivage du projet", async () => {
    const repository = depot();
    const cree = await repository.createProjetPortfolio(
      saisie({ couvertureMediaId: IMAGE_LIBRE })
    );
    await repository.archiveProjetPortfolio(cree.id);

    const medias = await repository.listMedias();
    expect(medias.find((media) => media.id === IMAGE_LIBRE)?.nbUtilisations).toBe(1);
    await expect(repository.archiveMedia(IMAGE_LIBRE)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("publie un brouillon existant et le dépublie", async () => {
    const repository = depot();
    const projets = await repository.listProjetsPortfolio();
    const brouillon = projets.find((projet) => projet.slug === "bibliotheque-ebene");
    expect(brouillon).toBeDefined();

    const publie = await repository.publishProjetPortfolio(brouillon!.id);
    expect(publie.statut).toBe("PUBLIE");
    expect(publie.publieLe).not.toBeNull();

    const depublie = await repository.unpublishProjetPortfolio(brouillon!.id);
    expect(depublie.statut).toBe("BROUILLON");
    expect(depublie.publieLe).toBeNull();
  });

  it("refuse un contenu associé archivé", async () => {
    const repository = depot();

    await expect(
      repository.createProjetPortfolio(
        saisie({ contenusAssocies: [CONTENU_ARCHIVE] })
      )
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("refuse le slug d'un autre projet, mais accepte le sien", async () => {
    const repository = depot();
    const projets = await repository.listProjetsPortfolio();
    const villa = projets.find((projet) => projet.slug === "villa-bastos")!;
    const duplex = projets.find((projet) => projet.slug === "duplex-simbock")!;

    await expect(
      repository.updateProjetPortfolio(duplex.id, saisieDepuis({ ...duplex, slug: "villa-bastos" }))
    ).rejects.toMatchObject({ code: "CONFLICT" });

    await expect(
      repository.updateProjetPortfolio(villa.id, saisieDepuis(villa))
    ).resolves.toMatchObject({ slug: "villa-bastos" });
  });

  it("refuse un identifiant de projet inconnu", async () => {
    const repository = depot();

    await expect(
      repository.updateProjetPortfolio(crypto.randomUUID(), saisie())
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

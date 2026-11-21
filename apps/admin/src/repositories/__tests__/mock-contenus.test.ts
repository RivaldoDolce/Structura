import { describe, expect, it } from "vitest";

import { MockAdminRepository } from "../mock-admin-repository";
import { ErreurRepository } from "../erreur-repository";
import { CONTENUS_DEMO } from "@/fixtures/contenus";

import type { Contenu, SaisieContenu } from "@/schemas/contenu";

const INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const EBENISTERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02";
const GROS_OEUVRE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";
const TABLES = "b1b2c3d4-1111-4bbb-8bbb-111111111111";
const IMAGE_LIBRE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0a";

function depot(): MockAdminRepository {
  return new MockAdminRepository();
}

function saisie(partiel: Partial<SaisieContenu> = {}): SaisieContenu {
  return {
    sectionId: INGENIERIE,
    categorieId: GROS_OEUVRE,
    titre: "Nouveau contenu de démonstration",
    slug: "nouveau-contenu",
    extrait: "Un extrait de démonstration.",
    contenu: null,
    couvertureMediaId: null,
    seoTitre: null,
    seoDescription: null,
    ...partiel,
  };
}

/** Retrouve un contenu de démonstration par son slug, pour les tests d'action. */
async function parSlug(repository: MockAdminRepository, slug: string): Promise<Contenu> {
  const contenus = await repository.listContenus();
  const trouve = contenus.find((contenu) => contenu.slug === slug);
  if (!trouve) {
    throw new Error(`Aucun contenu de démonstration « ${slug} »`);
  }
  return trouve;
}

async function codeDe(promesse: Promise<unknown>): Promise<string> {
  return promesse.then(
    () => "aucune",
    (cause: unknown) => (cause instanceof ErreurRepository ? cause.code : "inconnu")
  );
}

describe("lecture des contenus", () => {
  it("les rend triés, dernière modification d'abord", async () => {
    const contenus = await depot().listContenus();
    const dates = contenus.map((contenu) => contenu.misAJourLe);

    expect(contenus).toHaveLength(12);
    expect(dates).toEqual([...dates].sort((gauche, droite) => droite.localeCompare(gauche)));
  });

  it("renvoie des copies : un écran qui muterait la valeur ne corrompt pas la source", async () => {
    const repository = depot();
    const premiere = await repository.listContenus();
    premiere[0]!.titre = "Titre trafiqué";

    const seconde = await repository.listContenus();
    expect(seconde[0]!.titre).not.toBe("Titre trafiqué");
  });

  it("compose les compteurs de sections et de catégories à partir des contenus réels", async () => {
    const repository = depot();
    const sections = await repository.listSections();
    const parCode = new Map(sections.map((section) => [section.code, section.nbContenus]));

    expect(parCode.get("INGENIERIE")).toBe(6);
    expect(parCode.get("EBENISTERIE")).toBe(4);
    expect(parCode.get("IMMOBILIER")).toBe(2);

    const categories = await repository.listCategories(INGENIERIE);
    const parNom = new Map(categories.map((categorie) => [categorie.nom, categorie.nbContenus]));
    expect(parNom.get("Gros oeuvre")).toBe(3);
    expect(parNom.get("Fondations")).toBe(2);
    expect(parNom.get("Semelles")).toBe(1);
    expect(parNom.get("Second oeuvre")).toBe(0);
  });

  it("ne référence que des entités existantes et des couvertures utilisables", async () => {
    const repository = depot();
    const sections = new Set((await repository.listSections()).map((section) => section.id));
    const categories = new Map<string, Set<string>>();
    for (const sectionId of sections) {
      categories.set(
        sectionId,
        new Set((await repository.listCategories(sectionId)).map((categorie) => categorie.id))
      );
    }
    const medias = new Map((await repository.listMedias()).map((media) => [media.id, media]));

    for (const contenu of CONTENUS_DEMO) {
      expect(sections.has(contenu.sectionId)).toBe(true);
      if (contenu.categorieId !== null) {
        expect(categories.get(contenu.sectionId)?.has(contenu.categorieId)).toBe(true);
      }
      if (contenu.couvertureMediaId !== null) {
        const media = medias.get(contenu.couvertureMediaId);
        expect(media).toBeDefined();
        expect(media?.mimeType.startsWith("image/")).toBe(true);
        expect(media?.statut).toBe("READY");
      }
    }
  });

  it("ne ment pas sur les usages des images de démonstration", async () => {
    // Chaque couverture de fixture compte dans le compteur de son image : le
    // badge « Utilisé par N contenus » ne peut pas afficher zéro pour une
    // image qui illustre une page.
    const repository = depot();
    const medias = await repository.listMedias();
    const couvertures = new Map<string, number>();
    for (const contenu of CONTENUS_DEMO) {
      if (contenu.couvertureMediaId !== null) {
        couvertures.set(
          contenu.couvertureMediaId,
          (couvertures.get(contenu.couvertureMediaId) ?? 0) + 1
        );
      }
    }

    for (const media of medias) {
      expect(media.nbUtilisations).toBeGreaterThanOrEqual(couvertures.get(media.id) ?? 0);
    }
    expect(couvertures.size).toBeGreaterThan(0);
  });

  it("expose les cinq brouillons attendus par le tableau de bord", async () => {
    const contenus = await depot().listContenus();
    expect(contenus.filter((contenu) => contenu.statut === "BROUILLON")).toHaveLength(5);
    expect(contenus.filter((contenu) => contenu.statut === "PUBLIE")).toHaveLength(5);
    expect(contenus.filter((contenu) => contenu.statut === "ARCHIVE")).toHaveLength(2);
  });
});

describe("création d'un contenu", () => {
  it("crée un brouillon et met les compteurs à jour immédiatement", async () => {
    const repository = depot();
    const cree = await repository.createContenu({ ...saisie(), type: "ARTICLE" });

    expect(cree.statut).toBe("BROUILLON");
    expect((await repository.listSections()).find((section) => section.id === INGENIERIE)?.nbContenus)
      .toBe(7);
    expect(
      (await repository.listCategories(INGENIERIE)).find((categorie) => categorie.id === GROS_OEUVRE)
        ?.nbContenus
    ).toBe(4);
  });

  it("refuse une adresse déjà prise dans la section, pas dans une autre", async () => {
    const repository = depot();
    await expect(
      codeDe(repository.createContenu({ ...saisie(), type: "ARTICLE", slug: "notre-methode" }))
    ).resolves.toBe("CONFLICT");

    const cree = await repository.createContenu({
      ...saisie({ sectionId: EBENISTERIE, categorieId: TABLES, slug: "notre-methode" }),
      type: "ARTICLE",
    });
    expect(cree.sectionId).toBe(EBENISTERIE);
  });

  it("refuse une catégorie qui n'appartient pas à la section", async () => {
    const repository = depot();
    await expect(
      codeDe(
        repository.createContenu({
          ...saisie({ sectionId: EBENISTERIE, categorieId: GROS_OEUVRE }),
          type: "ARTICLE",
        })
      )
    ).resolves.toBe("VALIDATION_ERROR");
  });
});

describe("usages des médias et couvertures", () => {
  it("compte, refuse l'archivage, puis libère le média quand la couverture est retirée", async () => {
    const repository = depot();
    const cree = await repository.createContenu({
      ...saisie({ couvertureMediaId: IMAGE_LIBRE }),
      type: "ARTICLE",
    });

    expect((await repository.listMedias()).find((media) => media.id === IMAGE_LIBRE)?.nbUtilisations)
      .toBe(1);
    await expect(codeDe(repository.archiveMedia(IMAGE_LIBRE))).resolves.toBe("CONFLICT");

    await repository.updateContenu(cree.id, {
      sectionId: cree.sectionId,
      categorieId: cree.categorieId,
      titre: cree.titre,
      slug: cree.slug,
      extrait: cree.extrait,
      contenu: cree.contenu,
      couvertureMediaId: null,
      seoTitre: cree.seoTitre,
      seoDescription: cree.seoDescription,
    });

    expect((await repository.listMedias()).find((media) => media.id === IMAGE_LIBRE)?.nbUtilisations)
      .toBe(0);
    const archive = await repository.archiveMedia(IMAGE_LIBRE);
    expect(archive.statut).toBe("ARCHIVED");
  });
});

describe("édition d'un contenu", () => {
  it("conserve le type figé et la date de création", async () => {
    const repository = depot();
    const avant = await parSlug(repository, "beton-arme-explique");
    const apres = await repository.updateContenu(avant.id, saisie({ titre: "Béton armé, autrement" }));

    expect(apres.type).toBe("RICH_TEXT");
    expect(apres.creeLe).toBe(avant.creeLe);
    expect(apres.titre).toBe("Béton armé, autrement");
  });

  it("refuse de modifier un contenu archivé", async () => {
    const repository = depot();
    const archive = await parSlug(repository, "duplex-jumele-etude-de-cas");
    await expect(codeDe(repository.updateContenu(archive.id, saisie()))).resolves.toBe("CONFLICT");
  });
});

describe("publication et archivage d'un contenu", () => {
  it("publie, dépublie puis archive avec les dates qui vont bien", async () => {
    const repository = depot();
    const brouillon = await parSlug(repository, "beton-arme-explique");

    const publie = await repository.publishContenu(brouillon.id);
    expect(publie.statut).toBe("PUBLIE");
    expect(publie.publieLe).not.toBeNull();

    const depublie = await repository.unpublishContenu(brouillon.id);
    expect(depublie.statut).toBe("BROUILLON");
    expect(depublie.publieLe).toBeNull();

    const archive = await repository.archiveContenu(brouillon.id);
    expect(archive.statut).toBe("ARCHIVE");
    expect(archive.supprimeLe).not.toBeNull();
    await expect(codeDe(repository.publishContenu(brouillon.id))).resolves.toBe("CONFLICT");
  });
});

describe("intégrité des fixtures", () => {
  it("décrit des contenus qui passent tous le schéma du DTO", async () => {
    // `MockAdminRepository` parse ses fixtures à la construction : si l'une
    // d'elles mentait, ce test échouerait avant même de lire un écran.
    const repository = depot();
    await expect(repository.listContenus()).resolves.toHaveLength(CONTENUS_DEMO.length);
    expect(new Set(CONTENUS_DEMO.map((contenu) => contenu.id)).size).toBe(CONTENUS_DEMO.length);
  });
});

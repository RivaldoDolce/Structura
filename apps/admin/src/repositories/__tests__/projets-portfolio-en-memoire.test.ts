import { describe, expect, it } from "vitest";

import { ErreurRepository } from "../erreur-repository";
import { ProjetsPortfolioEnMemoire } from "../projets-portfolio-en-memoire";

import type { DependancesProjetsPortfolio } from "../projets-portfolio-en-memoire";
import type { ProjetPortfolio, SaisieProjetPortfolio } from "@/schemas/portfolio";

/**
 * Le magasin du portfolio doit refuser tout ce que le formulaire ne peut pas
 * garantir seul : une section absente, une catégorie d'une autre section, une
 * image archivée, un contenu archivé, un slug déjà pris, une publication sans
 * couverture. Un mock permissif laisserait passer des écrans qui ne
 * fonctionneront qu'en Phase 6.
 */

const SECTION = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const AUTRE_SECTION = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02";
const CATEGORIE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";
const CATEGORIE_AUTRE = "a1b2c3d4-2222-4aaa-8aaa-222222222222";
const IMAGE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01";
const IMAGE_2 = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02";
const IMAGE_3 = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c03";
const IMAGE_ARCHIVEE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c04";
const IMAGE_PENDING = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c05";
const PDF = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c06";
const IMAGE_INCONNUE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8cff";
const CONTENU = "0c1e2d3a-0001-4b5c-8d9e-000000000001";
const CONTENU_ARCHIVE = "0c1e2d3a-0006-4b5c-8d9e-000000000006";
const CONTENU_INCONNU = "0c1e2d3a-00ff-4b5c-8d9e-0000000000ff";

const SECTIONS = new Set([SECTION, AUTRE_SECTION]);
const CATEGORIES = new Map([
  [CATEGORIE, SECTION],
  [CATEGORIE_AUTRE, AUTRE_SECTION],
]);
const MEDIAS = new Map([
  [IMAGE, { mimeType: "image/webp", statut: "READY" }],
  [IMAGE_2, { mimeType: "image/webp", statut: "READY" }],
  [IMAGE_3, { mimeType: "image/webp", statut: "READY" }],
  [IMAGE_ARCHIVEE, { mimeType: "image/webp", statut: "ARCHIVED" }],
  [IMAGE_PENDING, { mimeType: "image/webp", statut: "PENDING" }],
  [PDF, { mimeType: "application/pdf", statut: "READY" }],
]);
const CONTENUS = new Map([
  [CONTENU, { titre: "Ingénierie & construction : notre méthode", statut: "PUBLIE" }],
  [CONTENU_ARCHIVE, { titre: "Chantier : semelles et longrines", statut: "ARCHIVE" }],
]);

interface Magasin {
  depot: ProjetsPortfolioEnMemoire;
  usages: Map<string, number>;
  ajustements: { mediaId: string; delta: 1 | -1 }[];
}

function magasin(source: readonly ProjetPortfolio[] = []): Magasin {
  const usages = new Map<string, number>();
  const ajustements: { mediaId: string; delta: 1 | -1 }[] = [];

  const dependances: DependancesProjetsPortfolio = {
    sectionExiste: (id) => SECTIONS.has(id),
    categorieDeSection: (sectionId, categorieId) => CATEGORIES.get(categorieId) === sectionId,
    mediaPourImage: (id) => MEDIAS.get(id) ?? null,
    contenuPourAssociation: (id) => CONTENUS.get(id) ?? null,
    ajusterUtilisation: (mediaId, delta) => {
      ajustements.push({ mediaId, delta });
      usages.set(mediaId, (usages.get(mediaId) ?? 0) + delta);
    },
  };

  return { depot: new ProjetsPortfolioEnMemoire(source, dependances), usages, ajustements };
}

function saisie(partiel: Partial<SaisieProjetPortfolio> = {}): SaisieProjetPortfolio {
  return {
    titre: "Villa Bastos",
    slug: "villa-bastos",
    resume: "Villa contemporaine R+1, structure béton armé et menuiseries sur mesure.",
    description: "Une villa livrée clé en main, de l'étude de structure à la réception.",
    localisation: "Bastos, Yaoundé",
    annee: 2025,
    surface: "340 m²",
    sectionId: SECTION,
    categorieId: CATEGORIE,
    couvertureMediaId: IMAGE,
    galerie: [IMAGE_2],
    contenusAssocies: [CONTENU],
    ...partiel,
  };
}

function projet(partiel: Partial<ProjetPortfolio> = {}): ProjetPortfolio {
  return {
    id: crypto.randomUUID(),
    ...saisie(),
    statut: "PUBLIE",
    publieLe: "2026-10-01T09:00:00.000Z",
    creeLe: "2026-09-01T09:00:00.000Z",
    misAJourLe: "2026-10-01T09:00:00.000Z",
    supprimeLe: null,
    ...partiel,
  };
}

async function refus(action: () => Promise<unknown>): Promise<ErreurRepository> {
  try {
    await action();
  } catch (erreur) {
    expect(erreur).toBeInstanceOf(ErreurRepository);
    return erreur as ErreurRepository;
  }
  throw new Error("Le magasin aurait dû refuser l'opération.");
}

describe("liste et lecture", () => {
  it("trie par dernière modification, puis par titre", async () => {
    const ancien = projet({
      titre: "Ancien projet",
      slug: "ancien-projet",
      misAJourLe: "2026-09-01T09:00:00.000Z",
    });
    const recent = projet({
      titre: "Projet récent",
      slug: "projet-recent",
      misAJourLe: "2026-10-01T09:00:00.000Z",
    });
    const { depot } = magasin([ancien, recent]);

    expect((await depot.lister()).map((item) => item.titre)).toEqual([
      "Projet récent",
      "Ancien projet",
    ]);
  });

  it("rend des copies : une liste mutée ne contamine pas le magasin", async () => {
    const { depot } = magasin([projet()]);
    const liste = await depot.lister();
    liste[0]!.titre = "Titre modifié à la main";

    expect((await depot.lister())[0]?.titre).toBe("Villa Bastos");
  });
});

describe("création", () => {
  it("crée toujours un brouillon, avec ses dates et sans publication", async () => {
    const { depot } = magasin();
    const cree = await depot.creer(saisie());

    expect(cree.statut).toBe("BROUILLON");
    expect(cree.publieLe).toBeNull();
    expect(cree.supprimeLe).toBeNull();
    expect(cree.creeLe).toBe(cree.misAJourLe);
    expect(cree.id).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it("ignore un statut ou des dates forgés dans la saisie", async () => {
    const { depot } = magasin();
    const cree = await depot.creer({
      ...saisie(),
      statut: "PUBLIE",
      publieLe: "2020-01-01T00:00:00.000Z",
      supprimeLe: "2020-01-01T00:00:00.000Z",
    });

    expect(cree.statut).toBe("BROUILLON");
    expect(cree.publieLe).toBeNull();
    expect(cree.supprimeLe).toBeNull();
  });

  it("compte la couverture et chaque image de galerie", async () => {
    const { depot, usages } = magasin();
    await depot.creer(saisie());

    expect(usages.get(IMAGE)).toBe(1);
    expect(usages.get(IMAGE_2)).toBe(1);
  });

  it("refuse une section inconnue", async () => {
    const { depot } = magasin();
    const erreur = await refus(() =>
      depot.creer(saisie({ sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6aff" }))
    );

    expect(erreur.code).toBe("VALIDATION_ERROR");
    expect(erreur.message).toContain("section");
  });

  it("refuse une catégorie qui n'appartient pas à la section", async () => {
    const { depot } = magasin();
    const erreur = await refus(() =>
      depot.creer(saisie({ sectionId: AUTRE_SECTION, categorieId: CATEGORIE }))
    );

    expect(erreur.code).toBe("VALIDATION_ERROR");
    expect(erreur.message).toContain("catégorie");
  });

  it("refuse une couverture inconnue, non image, archivée ou en attente", async () => {
    const { depot } = magasin();

    expect((await refus(() => depot.creer(saisie({ couvertureMediaId: IMAGE_INCONNUE })))).message).toContain(
      "couverture"
    );
    expect((await refus(() => depot.creer(saisie({ couvertureMediaId: PDF })))).message).toContain(
      "image"
    );
    expect(
      (await refus(() => depot.creer(saisie({ couvertureMediaId: IMAGE_ARCHIVEE })))).message
    ).toContain("archivé");
    expect(
      (await refus(() => depot.creer(saisie({ couvertureMediaId: IMAGE_PENDING })))).message
    ).toContain("prêt");
  });

  it("refuse une image de galerie inconnue, non image ou archivée", async () => {
    const { depot } = magasin();

    expect((await refus(() => depot.creer(saisie({ galerie: [IMAGE_INCONNUE] })))).message).toContain(
      "galerie"
    );
    expect((await refus(() => depot.creer(saisie({ galerie: [PDF] })))).message).toContain(
      "galerie"
    );
    expect(
      (await refus(() => depot.creer(saisie({ galerie: [IMAGE_ARCHIVEE] })))).message
    ).toContain("archivé");
  });

  it("refuse une couverture répétée dans la galerie ou un doublon", async () => {
    const { depot } = magasin();

    expect((await refus(() => depot.creer(saisie({ galerie: [IMAGE] })))).code).toBe(
      "VALIDATION_ERROR"
    );
    expect(
      (await refus(() => depot.creer(saisie({ galerie: [IMAGE_2, IMAGE_2] })))).code
    ).toBe("VALIDATION_ERROR");
  });

  it("refuse un contenu associé inconnu ou archivé", async () => {
    const { depot } = magasin();

    expect(
      (await refus(() => depot.creer(saisie({ contenusAssocies: [CONTENU_INCONNU] })))).message
    ).toContain("contenu");
    expect(
      (await refus(() => depot.creer(saisie({ contenusAssocies: [CONTENU_ARCHIVE] })))).message
    ).toContain("archivé");
  });

  it("refuse un slug déjà pris, même dans une autre section, en nommant l'occupant", async () => {
    const { depot } = magasin();
    await depot.creer(saisie());

    const erreur = await refus(() =>
      depot.creer(saisie({ sectionId: AUTRE_SECTION, categorieId: null }))
    );

    expect(erreur.code).toBe("CONFLICT");
    expect(erreur.message).toContain("villa-bastos");
    expect(erreur.message).toContain("Villa Bastos");
  });
});

describe("édition", () => {
  it("met à jour les champs et la date de modification", async () => {
    const { depot } = magasin();
    const cree = await depot.creer(saisie());
    const modifie = await depot.modifier(
      cree.id,
      saisie({ titre: "Villa Bastos — extension", slug: "villa-bastos-extension" })
    );

    expect(modifie.titre).toBe("Villa Bastos — extension");
    expect(modifie.slug).toBe("villa-bastos-extension");
    expect(modifie.misAJourLe >= cree.misAJourLe).toBe(true);
  });

  it("refuse de modifier un projet archivé", async () => {
    const { depot } = magasin();
    const cree = await depot.creer(saisie());
    await depot.archiver(cree.id);

    const erreur = await refus(() => depot.modifier(cree.id, saisie({ titre: "Autre" })));

    expect(erreur.code).toBe("CONFLICT");
    expect(erreur.message).toContain("archivé");
  });

  it("refuse le slug d'un autre projet mais accepte le sien", async () => {
    const { depot } = magasin();
    const premier = await depot.creer(saisie());
    const second = await depot.creer(
      saisie({ titre: "Duplex Simbock", slug: "duplex-simbock", couvertureMediaId: IMAGE_3 })
    );

    expect((await depot.modifier(premier.id, saisie())).slug).toBe("villa-bastos");
    const erreur = await refus(() =>
      depot.modifier(second.id, saisie({ titre: "Duplex Simbock", slug: "villa-bastos" }))
    );
    expect(erreur.code).toBe("CONFLICT");
  });

  it("ajuste les usages par différence, sans perdre une image déplacée", async () => {
    const { depot, usages } = magasin();
    const cree = await depot.creer(saisie({ couvertureMediaId: IMAGE, galerie: [IMAGE_2] }));
    await depot.modifier(
      cree.id,
      saisie({
        couvertureMediaId: IMAGE_3,
        galerie: [IMAGE],
        titre: "Villa Bastos — galerie",
        slug: "villa-bastos-galerie",
      })
    );

    expect(usages.get(IMAGE)).toBe(1);
    expect(usages.get(IMAGE_2)).toBe(0);
    expect(usages.get(IMAGE_3)).toBe(1);
  });

  it("ignore un statut forgé dans la saisie de modification", async () => {
    const { depot } = magasin();
    const cree = await depot.creer(saisie());
    const modifie = await depot.modifier(cree.id, {
      ...saisie(),
      statut: "PUBLIE",
      publieLe: "2020-01-01T00:00:00.000Z",
    });

    expect(modifie.statut).toBe("BROUILLON");
    expect(modifie.publieLe).toBeNull();
  });

  it("distingue un identifiant mal formé d'un projet absent", async () => {
    const { depot } = magasin();

    expect((await refus(() => depot.modifier("x", saisie()))).code).toBe("VALIDATION_ERROR");
    expect((await refus(() => depot.modifier(crypto.randomUUID(), saisie()))).code).toBe(
      "NOT_FOUND"
    );
  });
});

describe("publication, dépublication et archivage", () => {
  it("publie un brouillon complet et horodate la publication", async () => {
    const { depot } = magasin();
    const cree = await depot.creer(saisie());
    const publie = await depot.publier(cree.id);

    expect(publie.statut).toBe("PUBLIE");
    expect(publie.publieLe).not.toBeNull();
    expect(publie.misAJourLe).toBe(publie.publieLe);
  });

  it("refuse de publier un projet sans couverture", async () => {
    const { depot } = magasin();
    const cree = await depot.creer(saisie({ couvertureMediaId: null }));
    const erreur = await refus(() => depot.publier(cree.id));

    expect(erreur.code).toBe("CONFLICT");
    expect(erreur.message).toContain("couverture");
  });

  it("refuse de publier un projet déjà publié ou archivé", async () => {
    const { depot } = magasin();
    const cree = await depot.creer(saisie());
    await depot.publier(cree.id);

    expect((await refus(() => depot.publier(cree.id))).message).toContain("déjà publié");

    const autre = await depot.creer(saisie({ titre: "Autre", slug: "autre" }));
    await depot.archiver(autre.id);
    expect((await refus(() => depot.publier(autre.id))).message).toContain("archivé");
  });

  it("dépublie un publié et efface la date", async () => {
    const { depot } = magasin();
    const cree = await depot.creer(saisie());
    await depot.publier(cree.id);
    const depublie = await depot.depublier(cree.id);

    expect(depublie.statut).toBe("BROUILLON");
    expect(depublie.publieLe).toBeNull();
  });

  it("refuse de dépublier un brouillon", async () => {
    const { depot } = magasin();
    const cree = await depot.creer(saisie());

    expect((await refus(() => depot.depublier(cree.id))).message).toContain("pas publié");
  });

  it("archive un publié sans libérer ses images", async () => {
    const { depot, usages } = magasin();
    const cree = await depot.creer(saisie());
    await depot.publier(cree.id);
    const archive = await depot.archiver(cree.id);

    expect(archive.statut).toBe("ARCHIVE");
    expect(archive.publieLe).toBeNull();
    expect(archive.supprimeLe).not.toBeNull();
    expect(usages.get(IMAGE)).toBe(1);
    expect(usages.get(IMAGE_2)).toBe(1);
  });

  it("refuse d'archiver un déjà archivé", async () => {
    const { depot } = magasin();
    const cree = await depot.creer(saisie());
    await depot.archiver(cree.id);

    expect((await refus(() => depot.archiver(cree.id))).message).toContain("déjà archivé");
  });
});

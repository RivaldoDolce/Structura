import { beforeEach, describe, expect, it } from "vitest";

import { PlansEnMemoire, type DependancesPlans } from "../plans-en-memoire";

import type { Plan, SaisieCreationPlan, SaisiePlan } from "@/schemas/plan";

/**
 * Magasin des plans : ce que le futur service refusera déjà aujourd'hui.
 *
 * Les invariants tenus ici ne peuvent pas l'être par le formulaire seul : la
 * référence est unique, la couverture est une image prête, le fichier complet
 * est un document prêt, et une publication a toujours de quoi se vendre.
 */

const IMAGE_VILLA = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07";
const IMAGE_DUPLEX = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c05";
const IMAGE_BIBLIOTHEQUE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c08";
const DOCUMENT_STRUCTURE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d";
const DOCUMENT_ARCHIVE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0e";

/** Médias de test : la forme exacte que le dépôt mock injectera. */
const MEDIAS: Record<string, { mimeType: string; statut: string }> = {
  [IMAGE_VILLA]: { mimeType: "image/webp", statut: "READY" },
  [IMAGE_DUPLEX]: { mimeType: "image/webp", statut: "READY" },
  [IMAGE_BIBLIOTHEQUE]: { mimeType: "image/webp", statut: "READY" },
  [DOCUMENT_STRUCTURE]: { mimeType: "application/pdf", statut: "READY" },
  [DOCUMENT_ARCHIVE]: { mimeType: "application/pdf", statut: "ARCHIVED" },
};

const usages = new Map<string, number>();

function dependances(): DependancesPlans {
  usages.clear();
  return {
    mediaPourImage: (id) => MEDIAS[id] ?? null,
    mediaPourDocument: (id) => MEDIAS[id] ?? null,
    ajusterUtilisation: (id, delta) => {
      usages.set(id, (usages.get(id) ?? 0) + delta);
    },
  };
}

function saisie(overrides: Partial<SaisiePlan> = {}): SaisiePlan {
  return {
    titre: "Villa R+1 patio padouk",
    typeBatiment: "villa",
    prixFcfa: 4_500_000,
    superficieM2: 340,
    nbNiveaux: 2,
    nbChambres: 5,
    nbSallesDeBain: 4,
    description: "Villa contemporaine R+1, structure béton armé et menuiseries en padouk.",
    caracteristiques: ["Patio ventilé", "Menuiseries padouk"],
    couvertureMediaId: IMAGE_VILLA,
    fichierMediaId: DOCUMENT_STRUCTURE,
    galerie: [],
    ...overrides,
  };
}

/** La création étend la saisie d'édition d'une référence, comme le schéma. */
function saisieCreation(overrides: Partial<SaisieCreationPlan> = {}): SaisieCreationPlan {
  return {
    ...saisie(),
    reference: "ST-VILLA-R1-PAD",
    ...overrides,
  };
}

function planSource(overrides: Partial<Plan> = {}): Plan {
  return {
    id: "1f0a2b3c-4d5e-4f6a-8b9c-0d1e2f3a4b01",
    reference: "ST-VILLA-R1-PAD",
    titre: "Villa R+1 patio padouk",
    typeBatiment: "villa",
    prixFcfa: 4_500_000,
    superficieM2: 340,
    nbNiveaux: 2,
    nbChambres: 5,
    nbSallesDeBain: 4,
    description: "Villa contemporaine R+1, structure béton armé et menuiseries en padouk.",
    caracteristiques: ["Patio ventilé"],
    couvertureMediaId: IMAGE_VILLA,
    fichierMediaId: DOCUMENT_STRUCTURE,
    galerie: [],
    nbVentes: 0,
    statut: "BROUILLON",
    publieLe: null,
    creeLe: "2026-10-10T08:00:00.000Z",
    misAJourLe: "2026-10-10T08:00:00.000Z",
    supprimeLe: null,
    ...overrides,
  };
}

describe("PlansEnMemoire — lecture", () => {
  let magasin: PlansEnMemoire;

  beforeEach(() => {
    magasin = new PlansEnMemoire([], dependances());
  });

  it("crée toujours un brouillon, horodaté", async () => {
    const cree = await magasin.creer(saisieCreation());

    expect(cree.statut).toBe("BROUILLON");
    expect(cree.publieLe).toBeNull();
    expect(cree.supprimeLe).toBeNull();
    expect(cree.nbVentes).toBe(0);
    expect(cree.creeLe).toBe(cree.misAJourLe);
  });

  it("refuse une saisie invalide sans rien créer", async () => {
    await expect(magasin.creer(saisieCreation({ prixFcfa: -1 }))).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(magasin.lister()).resolves.toHaveLength(0);
  });

  it("refuse une référence déjà prise, en nommant l'occupant", async () => {
    await magasin.creer(saisieCreation());

    await expect(
      magasin.creer(saisieCreation({ titre: "Autre villa", reference: "ST-VILLA-R1-PAD" }))
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: expect.stringContaining("ST-VILLA-R1-PAD"),
    });
  });

  it("compte les usages des médias posés à la création", async () => {
    await magasin.creer(
      saisieCreation({ galerie: [IMAGE_DUPLEX, IMAGE_BIBLIOTHEQUE] })
    );

    expect(usages.get(IMAGE_VILLA)).toBe(1);
    expect(usages.get(IMAGE_DUPLEX)).toBe(1);
    expect(usages.get(IMAGE_BIBLIOTHEQUE)).toBe(1);
    expect(usages.get(DOCUMENT_STRUCTURE)).toBe(1);
  });
});

describe("PlansEnMemoire — références média", () => {
  let magasin: PlansEnMemoire;

  beforeEach(() => {
    magasin = new PlansEnMemoire([], dependances());
  });

  it("refuse une couverture inconnue, non image ou archivée", async () => {
    await expect(
      magasin.creer(saisieCreation({ couvertureMediaId: "inconnu" }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      magasin.creer(saisieCreation({ couvertureMediaId: DOCUMENT_STRUCTURE }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      magasin.creer(saisieCreation({ couvertureMediaId: DOCUMENT_ARCHIVE }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("refuse un fichier complet inconnu, non document ou archivé", async () => {
    await expect(
      magasin.creer(saisieCreation({ fichierMediaId: "inconnu" }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      magasin.creer(saisieCreation({ fichierMediaId: IMAGE_VILLA }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      magasin.creer(saisieCreation({ fichierMediaId: DOCUMENT_ARCHIVE }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("refuse une image de galerie inconnue ou non image", async () => {
    await expect(
      magasin.creer(saisieCreation({ galerie: ["inconnu"] }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      magasin.creer(saisieCreation({ galerie: [DOCUMENT_STRUCTURE] }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("PlansEnMemoire — édition", () => {
  it("enregistre les champs éditables et avance la date de mise à jour", async () => {
    const magasin = new PlansEnMemoire([planSource()], dependances());
    const modifie = await magasin.modifier(planSource().id, saisie({ prixFcfa: 5_200_000 }));

    expect(modifie.prixFcfa).toBe(5_200_000);
    expect(modifie.misAJourLe >= planSource().misAJourLe).toBe(true);
  });

  it("ne change jamais la référence ni le statut", async () => {
    const magasin = new PlansEnMemoire([planSource()], dependances());
    const avant = planSource();
    const modifie = await magasin.modifier(avant.id, saisie({ titre: "Renommé" }));

    expect(modifie.reference).toBe(avant.reference);
    expect(modifie.statut).toBe("BROUILLON");
  });

  it("refuse de modifier un plan archivé", async () => {
    const archive = planSource({ statut: "ARCHIVE", supprimeLe: "2026-10-20T10:00:00.000Z" });
    const magasin = new PlansEnMemoire([archive], dependances());

    await expect(magasin.modifier(archive.id, saisie())).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("ajuste les usages par différence d'ensembles, sans double comptage", async () => {
    const magasin = new PlansEnMemoire([planSource()], dependances());
    usages.set(IMAGE_VILLA, 1);
    usages.set(IMAGE_DUPLEX, 0);

    await magasin.modifier(
      planSource().id,
      saisie({ couvertureMediaId: IMAGE_DUPLEX, galerie: [IMAGE_VILLA] })
    );

    // La villa passe de couverture à galerie : toujours utilisée une fois.
    expect(usages.get(IMAGE_VILLA)).toBe(1);
    expect(usages.get(IMAGE_DUPLEX)).toBe(1);
  });

  it("retire un fichier complet à l'édition et libère son usage", async () => {
    const magasin = new PlansEnMemoire([planSource()], dependances());
    usages.set(DOCUMENT_STRUCTURE, 1);

    await magasin.modifier(planSource().id, saisie({ fichierMediaId: null }));

    expect(usages.get(DOCUMENT_STRUCTURE)).toBe(0);
  });
});

describe("PlansEnMemoire — publication", () => {
  it("publie un plan complet et horodate", async () => {
    const magasin = new PlansEnMemoire([planSource()], dependances());
    const publie = await magasin.publier(planSource().id);

    expect(publie.statut).toBe("PUBLIE");
    expect(publie.publieLe).not.toBeNull();
  });

  it("refuse de publier un archivé, un déjà publié, un plan sans couverture", async () => {
    const archive = planSource({ statut: "ARCHIVE", supprimeLe: "2026-10-20T10:00:00.000Z" });
    const publie = planSource({ statut: "PUBLIE", publieLe: "2026-10-15T10:00:00.000Z" });
    const sansCouverture = planSource({ couvertureMediaId: null, galerie: [] });
    const magasin = new PlansEnMemoire([archive, publie, sansCouverture], dependances());

    await expect(magasin.publier(archive.id)).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(magasin.publier(publie.id)).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(magasin.publier(sansCouverture.id)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("dépublit un plan publié et efface la date", async () => {
    const publie = planSource({ statut: "PUBLIE", publieLe: "2026-10-15T10:00:00.000Z" });
    const magasin = new PlansEnMemoire([publie], dependances());

    const depublie = await magasin.depublier(publie.id);
    expect(depublie.statut).toBe("BROUILLON");
    expect(depublie.publieLe).toBeNull();

    await expect(magasin.depublier(publie.id)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("archive doucement : la fiche reste, les usages restent", async () => {
    const magasin = new PlansEnMemoire([planSource()], dependances());
    usages.set(IMAGE_VILLA, 1);
    usages.set(DOCUMENT_STRUCTURE, 1);

    const archive = await magasin.archiver(planSource().id);

    expect(archive.statut).toBe("ARCHIVE");
    expect(archive.supprimeLe).not.toBeNull();
    expect(archive.publieLe).toBeNull();
    // La référence subsiste : aucune image n'est libérée.
    expect(usages.get(IMAGE_VILLA)).toBe(1);
    expect(usages.get(DOCUMENT_STRUCTURE)).toBe(1);

    await expect(magasin.archiver(planSource().id)).rejects.toMatchObject({ code: "CONFLICT" });
  });
});

describe("PlansEnMemoire — lecture", () => {
  it("trie par dernière modification, puis titre", async () => {
    const recent = planSource({ misAJourLe: "2026-10-22T09:00:00.000Z" });
    const ancien = planSource({
      id: "1f0a2b3c-4d5e-4f6a-8b9c-0d1e2f3a4b02",
      reference: "ST-R4-ODZA-20",
      titre: "Immeuble R+4",
      misAJourLe: "2026-10-18T09:00:00.000Z",
    });
    const magasin = new PlansEnMemoire([ancien, recent], dependances());

    await expect(magasin.lister()).resolves.toEqual([recent, ancien]);
  });

  it("résout un identifiant mal formé en VALIDATION_ERROR, pas en NOT_FOUND", async () => {
    const magasin = new PlansEnMemoire([planSource()], dependances());

    await expect(magasin.publier("pas-un-uuid")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(magasin.publier("1f0a2b3c-4d5e-4f6a-8b9c-0d1e2f3a4b99")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("ne laisse pas fuir ses objets internes", async () => {
    const magasin = new PlansEnMemoire([planSource()], dependances());
    const liste = await magasin.lister();
    liste[0]!.titre = "Muté depuis l'extérieur";

    const relu = await magasin.lister();
    expect(relu[0]!.titre).toBe(planSource().titre);
    expect(relu).toHaveLength(1);
  });
});

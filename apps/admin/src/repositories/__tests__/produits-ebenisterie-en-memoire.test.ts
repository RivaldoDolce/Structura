import { beforeEach, describe, expect, it } from "vitest";

import {
  ProduitsEbenisterieEnMemoire,
  type DependancesProduits,
} from "../produits-ebenisterie-en-memoire";

import type { ProduitEbenisterie, SaisieCreationProduit, SaisieProduit } from "@/schemas/ebenisterie";

/**
 * Magasin de l'ébénisterie : ce que le futur service refusera déjà aujourd'hui.
 *
 * Les invariants tenus ici ne peuvent pas l'être par le formulaire seul : la
 * référence est unique, la couverture et la galerie ne désignent que des
 * images prêtes, et une publication a toujours de quoi se montrer.
 */

const IMAGE_TABLE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01";
const IMAGE_ATTELIER = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0c";
const DOCUMENT_PDF = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d";
const IMAGE_ARCHIVEE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0f";

/** Médias de test : la forme exacte que le dépôt mock injectera. */
const MEDIAS: Record<string, { mimeType: string; statut: string }> = {
  [IMAGE_TABLE]: { mimeType: "image/webp", statut: "READY" },
  [IMAGE_ATTELIER]: { mimeType: "image/webp", statut: "READY" },
  [DOCUMENT_PDF]: { mimeType: "application/pdf", statut: "READY" },
  [IMAGE_ARCHIVEE]: { mimeType: "image/webp", statut: "ARCHIVED" },
};

const usages = new Map<string, number>();

function dependances(): DependancesProduits {
  usages.clear();
  return {
    mediaPourImage: (id) => MEDIAS[id] ?? null,
    ajusterUtilisation: (id, delta) => {
      usages.set(id, (usages.get(id) ?? 0) + delta);
    },
  };
}

function saisie(overrides: Partial<SaisieProduit> = {}): SaisieProduit {
  return {
    nom: "Table de réunion en padouk",
    essenceBois: "padouk",
    prixFcfa: 850_000,
    longueurCm: 360,
    largeurCm: 120,
    hauteurCm: 75,
    description: "Table monobloc douze places, finition mate, piétement fuselé.",
    options: ["Finition mate", "Passage de câbles intégré"],
    couvertureMediaId: IMAGE_TABLE,
    galerie: [],
    ...overrides,
  };
}

/** La création étend la saisie d'édition d'une référence, comme le schéma. */
function saisieCreation(overrides: Partial<SaisieCreationProduit> = {}): SaisieCreationProduit {
  return {
    ...saisie(),
    reference: "EB-TABLE-PAD-12",
    ...overrides,
  };
}

function produitSource(overrides: Partial<ProduitEbenisterie> = {}): ProduitEbenisterie {
  return {
    id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0a01",
    reference: "EB-TABLE-PAD-12",
    ...saisie(),
    nbVentes: 0,
    statut: "BROUILLON",
    publieLe: null,
    creeLe: "2026-10-10T08:00:00.000Z",
    misAJourLe: "2026-10-10T08:00:00.000Z",
    supprimeLe: null,
    ...overrides,
  };
}

describe("ProduitsEbenisterieEnMemoire — création et identité", () => {
  let magasin: ProduitsEbenisterieEnMemoire;

  beforeEach(() => {
    magasin = new ProduitsEbenisterieEnMemoire([], dependances());
  });

  it("crée toujours un brouillon, horodaté, sans ventes", async () => {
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
      magasin.creer(saisieCreation({ nom: "Autre table", reference: "EB-TABLE-PAD-12" }))
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: expect.stringContaining("EB-TABLE-PAD-12"),
    });
  });

  it("compte les usages des images posées à la création", async () => {
    await magasin.creer(saisieCreation({ galerie: [IMAGE_ATTELIER] }));

    expect(usages.get(IMAGE_TABLE)).toBe(1);
    expect(usages.get(IMAGE_ATTELIER)).toBe(1);
  });
});

describe("ProduitsEbenisterieEnMemoire — références média", () => {
  let magasin: ProduitsEbenisterieEnMemoire;

  beforeEach(() => {
    magasin = new ProduitsEbenisterieEnMemoire([], dependances());
  });

  it("refuse une couverture inconnue, non image ou archivée", async () => {
    await expect(
      magasin.creer(saisieCreation({ couvertureMediaId: "inconnu" }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      magasin.creer(saisieCreation({ couvertureMediaId: DOCUMENT_PDF }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      magasin.creer(saisieCreation({ couvertureMediaId: IMAGE_ARCHIVEE }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("refuse une image de galerie inconnue ou déjà en couverture", async () => {
    await expect(
      magasin.creer(saisieCreation({ galerie: ["inconnu"] }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      magasin.creer(
        saisieCreation({
          couvertureMediaId: IMAGE_TABLE,
          galerie: [IMAGE_TABLE],
        })
      )
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("ProduitsEbenisterieEnMemoire — édition et cycle éditorial", () => {
  it("enregistre les champs éditables sans toucher à la référence ni au statut", async () => {
    const source = produitSource();
    const magasin = new ProduitsEbenisterieEnMemoire([source], dependances());
    const modifie = await magasin.modifier(source.id, saisie({ prixFcfa: 900_000 }));

    expect(modifie.prixFcfa).toBe(900_000);
    expect(modifie.reference).toBe(source.reference);
    expect(modifie.statut).toBe("BROUILLON");
    expect(modifie.misAJourLe >= source.misAJourLe).toBe(true);
  });

  it("refuse de modifier un produit archivé", async () => {
    const archive = produitSource({
      statut: "ARCHIVE",
      supprimeLe: "2026-10-20T10:00:00.000Z",
    });
    const magasin = new ProduitsEbenisterieEnMemoire([archive], dependances());

    await expect(magasin.modifier(archive.id, saisie())).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("ajuste les usages par différence d'ensembles, sans double comptage", async () => {
    const magasin = new ProduitsEbenisterieEnMemoire([produitSource()], dependances());
    usages.set(IMAGE_TABLE, 1);
    usages.set(IMAGE_ATTELIER, 0);

    await magasin.modifier(
      produitSource().id,
      saisie({ couvertureMediaId: IMAGE_ATTELIER, galerie: [IMAGE_TABLE] })
    );

    // La table passe de couverture à galerie : toujours utilisée une fois.
    expect(usages.get(IMAGE_TABLE)).toBe(1);
    expect(usages.get(IMAGE_ATTELIER)).toBe(1);
  });

  it("publie un produit complet et horodate", async () => {
    const magasin = new ProduitsEbenisterieEnMemoire([produitSource()], dependances());
    const publie = await magasin.publier(produitSource().id);

    expect(publie.statut).toBe("PUBLIE");
    expect(publie.publieLe).not.toBeNull();
  });

  it("refuse de publier un archivé, un déjà publié, un produit sans couverture", async () => {
    const archive = produitSource({
      statut: "ARCHIVE",
      supprimeLe: "2026-10-20T10:00:00.000Z",
    });
    const publie = produitSource({ statut: "PUBLIE", publieLe: "2026-10-15T10:00:00.000Z" });
    const sansCouverture = produitSource({ couvertureMediaId: null, galerie: [] });
    const magasin = new ProduitsEbenisterieEnMemoire(
      [archive, publie, sansCouverture],
      dependances()
    );

    await expect(magasin.publier(archive.id)).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(magasin.publier(publie.id)).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(magasin.publier(sansCouverture.id)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("dépublit un produit publié et efface la date", async () => {
    const publie = produitSource({ statut: "PUBLIE", publieLe: "2026-10-15T10:00:00.000Z" });
    const magasin = new ProduitsEbenisterieEnMemoire([publie], dependances());

    const depublie = await magasin.depublier(publie.id);
    expect(depublie.statut).toBe("BROUILLON");
    expect(depublie.publieLe).toBeNull();

    await expect(magasin.depublier(publie.id)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("archive doucement : la fiche reste, les usages restent", async () => {
    const magasin = new ProduitsEbenisterieEnMemoire([produitSource()], dependances());
    usages.set(IMAGE_TABLE, 1);

    const archive = await magasin.archiver(produitSource().id);

    expect(archive.statut).toBe("ARCHIVE");
    expect(archive.supprimeLe).not.toBeNull();
    expect(archive.publieLe).toBeNull();
    expect(usages.get(IMAGE_TABLE)).toBe(1);

    await expect(magasin.archiver(produitSource().id)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("trie par dernière modification, puis nom", async () => {
    const recent = produitSource({ misAJourLe: "2026-10-22T09:00:00.000Z" });
    const ancien = produitSource({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0a02",
      reference: "EB-BIBLIO-EBENE",
      nom: "Bibliothèque basse en ébène",
      misAJourLe: "2026-10-18T09:00:00.000Z",
    });
    const magasin = new ProduitsEbenisterieEnMemoire([ancien, recent], dependances());

    await expect(magasin.lister()).resolves.toEqual([recent, ancien]);
  });

  it("résout un identifiant mal formé en VALIDATION_ERROR, pas en NOT_FOUND", async () => {
    const magasin = new ProduitsEbenisterieEnMemoire([produitSource()], dependances());

    await expect(magasin.publier("pas-un-uuid")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(
      magasin.publier("3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0a99")
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("ne laisse pas fuir ses objets internes", async () => {
    const magasin = new ProduitsEbenisterieEnMemoire([produitSource()], dependances());
    const liste = await magasin.lister();
    liste[0]!.nom = "Muté depuis l'extérieur";

    const relu = await magasin.lister();
    expect(relu[0]!.nom).toBe(produitSource().nom);
  });
});

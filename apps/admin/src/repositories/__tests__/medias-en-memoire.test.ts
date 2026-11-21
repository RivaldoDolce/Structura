import { describe, expect, it } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MediasEnMemoire } from "@/repositories/medias-en-memoire";

import type { SaisieImportMedia } from "@/schemas/media";

/**
 * Magasin des médias.
 *
 * Il reproduit le service : il valide ses entrées, refuse avec le code
 * d'erreur qui correspondra à la réponse HTTP, et n'écrit jamais un lot à
 * moitié. Un mock qui accepte tout laisserait passer des écrans qui ne
 * fonctionneront qu'en Phase 6.
 */
function magasin(): MediasEnMemoire {
  return new MediasEnMemoire(MEDIAS_DEMO);
}

/**
 * Saisie d'image, ajustable champ par champ.
 *
 * `mimeType` accepte volontairement une chaîne : le type du dépôt ne liste que
 * les formats administrables, or ces tests doivent pouvoir fabriquer un dépôt
 * **refusé** pour éprouver le magasin. La conversion finale est donc explicite,
 * et la faute reste dans les données, pas dans le typage.
 */
function saisieImage(overrides: Partial<Omit<SaisieImportMedia, "mimeType">> & { mimeType?: string } = {}): SaisieImportMedia {
  return {
    nomFichier: "console-iroko-2.webp",
    mimeType: "image/webp",
    tailleOctets: 26582,
    largeur: 864,
    hauteur: 1152,
    altText: "Console en iroko massif dans l'atelier.",
    dossier: "atelier",
    ...overrides,
  } as SaisieImportMedia;
}

/** Identifiant d'un actif de démonstration, par nom de fichier. */
function identifiantDe(nomFichier: string): string {
  const trouve = MEDIAS_DEMO.find((media) => media.nomFichier === nomFichier);
  if (!trouve) {
    throw new Error(`Aucun actif de démonstration « ${nomFichier} »`);
  }
  return trouve.id;
}

describe("lister", () => {
  it("trie par import le plus récent, nom en départage", async () => {
    const actifs = await magasin().lister();
    const dates = actifs.map((actif) => actif.creeLe);

    expect(dates).toEqual([...dates].sort((gauche, droite) => droite.localeCompare(gauche)));
    expect(actifs.at(0)!.creeLe >= actifs.at(-1)!.creeLe).toBe(true);
  });

  it("rend une copie : retoucher le résultat ne corrompt pas la source", async () => {
    const depot = magasin();
    const premier = (await depot.lister())[0]!;
    premier.titre = "Titre falsifié";

    const relu = (await depot.lister()).find((actif) => actif.id === premier.id);
    expect(relu?.titre).not.toBe("Titre falsifié");
  });
});

describe("faits d'un média pour les compositions", () => {
  it("rend les faits d'une image et d'un document, ou null si l'actif est inconnu", () => {
    const depot = magasin();

    expect(depot.pourImage(identifiantDe("villa-patio-padouk-facade.webp"))).toEqual({
      mimeType: "image/webp",
      statut: "READY",
    });
    expect(depot.pourDocument(identifiantDe("plan-structure-r2.pdf"))).toEqual({
      mimeType: "application/pdf",
      statut: "READY",
    });
    expect(depot.pourDocument(identifiantDe("ancien-plan-masse.pdf"))).toEqual({
      mimeType: "application/pdf",
      statut: "ARCHIVED",
    });
    expect(depot.pourImage("inconnu")).toBeNull();
    expect(depot.pourDocument("inconnu")).toBeNull();
  });
});

describe("importer", () => {
  it("accepte un lot mixte et rend les actifs dans l'ordre déposé", async () => {
    const depot = magasin();
    const crees = await depot.importer([
      saisieImage(),
      saisieImage({
        nomFichier: "devis-bardage.pdf",
        mimeType: "application/pdf",
        tailleOctets: 240_000,
        largeur: null,
        hauteur: null,
        altText: null,
        dossier: "commercial",
      }),
    ]);

    expect(crees.map((media) => media.nomFichier)).toEqual([
      "console-iroko-2.webp",
      "devis-bardage.pdf",
    ]);
    expect(crees[0]?.statut).toBe("READY");
    expect(crees[0]?.nbUtilisations).toBe(0);
    expect(crees[0]?.publicUrl).toBeNull();
    expect(crees[1]?.dossier).toBe("commercial");
  });

  it("range les actifs en tête de liste, du plus récent au plus ancien", async () => {
    const depot = magasin();
    const [cree] = await depot.importer([saisieImage()]);
    const actifs = await depot.lister();
    expect(actifs[0]?.id).toBe(cree?.id);
  });

  it("refuse un lot vide", async () => {
    await expect(magasin().importer([])).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("refuse le lot entier dès qu'un fichier est refusé, sans rien écrire", async () => {
    const depot = magasin();
    const avant = await depot.lister();

    const echec = depot.importer([
      saisieImage(),
      saisieImage({ nomFichier: "archive.zip", mimeType: "application/zip", tailleOctets: 1200 }),
    ]);

    await expect(echec).rejects.toBeInstanceOf(ErreurRepository);
    await expect(echec).rejects.toThrow(/archive\.zip/);
    expect(await depot.lister()).toHaveLength(avant.length);
  });

  it("refuse deux fichiers du même nom dans un même lot", async () => {
    await expect(magasin().importer([saisieImage(), saisieImage()])).rejects.toThrow(
      /même nom|Deux fichiers/
    );
  });

  it("désambiguïse la clé de stockage quand le nom est déjà pris", async () => {
    const depot = magasin();
    // Le nom reste `.svg` d'un import à l'autre : c'est bien le suffixe qui
    // départage, et il se pose avant l'extension.
    const [premier] = await depot.importer([
      saisieImage({ nomFichier: "croquis.svg", mimeType: "image/svg+xml" }),
    ]);
    const [second] = await depot.importer([
      saisieImage({ nomFichier: "croquis.svg", mimeType: "image/svg+xml" }),
    ]);

    expect(premier?.storageKey).toBe("medias/atelier/croquis.svg");
    expect(second?.storageKey).toBe("medias/atelier/croquis-2.svg");
    expect(second?.storageKey).not.toBe(premier?.storageKey);
  });

  it("range un actif sans dossier à la racine de la bibliothèque", async () => {
    const [cree] = await magasin().importer([saisieImage({ dossier: null })]);
    expect(cree?.storageKey).toBe("medias/console-iroko-2.webp");
  });
});

describe("modifier", () => {
  it("enregistre les métadonnées sans toucher au fichier", async () => {
    const depot = magasin();
    const id = identifiantDe("macro-padouk.webp");
    const avant = (await depot.lister()).find((media) => media.id === id)!;

    const apres = await depot.modifier(id, {
      titre: "Padouk — veinure",
      altText: "Macro du grain d'une pièce de padouk rouge sombre.",
      legende: "Padouk scié à l'atelier.",
      dossier: "essences",
      pointFocalX: 0.4,
      pointFocalY: 0.6,
    });

    expect(apres.titre).toBe("Padouk — veinure");
    expect(apres.pointFocalX).toBe(0.4);
    expect(apres.storageKey).toBe(avant.storageKey);
    expect(apres.tailleOctets).toBe(avant.tailleOctets);
    expect(apres.misAJourLe >= avant.misAJourLe).toBe(true);
  });

  it("refuse de retirer le texte alternatif d'une image", async () => {
    const depot = magasin();
    const id = identifiantDe("macro-padouk.webp");

    await expect(
      depot.modifier(id, {
        titre: "Padouk",
        altText: null,
        legende: null,
        dossier: null,
        pointFocalX: null,
        pointFocalY: null,
      })
    ).rejects.toThrow(/alternatif/);
  });

  it("refuse un identifiant mal formé et un actif inconnu", async () => {
    const depot = magasin();
    await expect(
      depot.modifier("pas-un-identifiant", {
        titre: null,
        altText: null,
        legende: null,
        dossier: null,
        pointFocalX: null,
        pointFocalY: null,
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      depot.modifier("3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f6ff", {
        titre: null,
        altText: null,
        legende: null,
        dossier: null,
        pointFocalX: null,
        pointFocalY: null,
      })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuse de modifier un média archivé", async () => {
    const id = identifiantDe("ancien-plan-masse.pdf");
    await expect(
      magasin().modifier(id, {
        titre: null,
        altText: null,
        legende: null,
        dossier: null,
        pointFocalX: null,
        pointFocalY: null,
      })
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });
});

describe("archiver", () => {
  it("refuse d'archiver un média encore utilisé, en donnant le compte", async () => {
    const id = identifiantDe("bibliotheque-ebene.webp");
    const usages = MEDIAS_DEMO.find((media) => media.id === id)?.nbUtilisations ?? 0;
    const echec = magasin().archiver(id);

    await expect(echec).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(echec).rejects.toThrow(new RegExp(String(usages)));
  });

  it("archive un média inutilisé, sans le supprimer", async () => {
    const depot = magasin();
    const [cree] = await depot.importer([
      saisieImage({ nomFichier: "a-archiver.webp" }),
    ]);
    if (!cree) {
      throw new Error("Import de test vide");
    }

    const archive = await depot.archiver(cree.id);
    expect(archive.statut).toBe("ARCHIVED");
    expect(archive.supprimeLe).not.toBeNull();

    const relu = (await depot.lister()).find((media) => media.id === cree.id);
    expect(relu?.supprimeLe).not.toBeNull();
  });

  it("refuse un second archivage", async () => {
    const depot = magasin();
    const [cree] = await depot.importer([
      saisieImage({ nomFichier: "a-archiver-deux-fois.webp" }),
    ]);
    if (!cree) {
      throw new Error("Import de test vide");
    }
    await depot.archiver(cree.id);
    await expect(depot.archiver(cree.id)).rejects.toMatchObject({ code: "CONFLICT" });
  });
});

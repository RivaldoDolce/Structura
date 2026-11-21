import { describe, expect, it } from "vitest";

import { MockAdminRepository } from "../mock-admin-repository";
import { ErreurRepository } from "../erreur-repository";

import type { MediaAsset, SaisieEditionMedia, SaisieImportMedia } from "@/schemas/media";

/**
 * La médiathèque à travers le contrat du dépôt.
 *
 * Les écrans ne connaissent que ces quatre méthodes : elles doivent porter les
 * mêmes règles que le magasin — validation des entrées, refus typés, lot
 * atomique — sans que le dépôt les réécrive. Ce fichier vérifie la traversée,
 * pas la règle : celle-ci est déjà spécifiée par le test du magasin.
 */
function depot(): MockAdminRepository {
  return new MockAdminRepository();
}

/**
 * Saisie d'import, ajustable champ par champ.
 *
 * `mimeType` accepte une chaîne libre : ces tests doivent pouvoir déposer un
 * format que le service refusera. La conversion finale est explicite.
 */
function saisieImport(
  overrides: Partial<Omit<SaisieImportMedia, "mimeType">> & { mimeType?: string } = {}
): SaisieImportMedia {
  return {
    nomFichier: "meuble-chene.webp",
    mimeType: "image/webp",
    tailleOctets: 42_000,
    largeur: 1200,
    hauteur: 900,
    altText: "Meuble bas en chêne clair devant un mur blanc.",
    dossier: "atelier",
    ...overrides,
  } as SaisieImportMedia;
}

function saisieEdition(overrides: Partial<SaisieEditionMedia> = {}): SaisieEditionMedia {
  return {
    titre: null,
    altText: null,
    legende: null,
    dossier: null,
    pointFocalX: null,
    pointFocalY: null,
    ...overrides,
  };
}

/** Actif de démonstration, retrouvé par son nom de fichier. */
async function parNomFichier(repository: MockAdminRepository, nom: string): Promise<MediaAsset> {
  const medias = await repository.listMedias();
  const trouve = medias.find((media) => media.nomFichier === nom);
  if (!trouve) {
    throw new Error(`Aucun actif de démonstration « ${nom} »`);
  }
  return trouve;
}

describe("lecture de la médiathèque", () => {
  it("les rend triés, import le plus récent d'abord", async () => {
    const medias = await depot().listMedias();
    const dates = medias.map((media) => media.creeLe);

    expect(medias.length).toBeGreaterThan(1);
    expect(dates).toEqual([...dates].sort((gauche, droite) => droite.localeCompare(gauche)));
  });

  it("renvoie des copies : un écran qui muterait la valeur ne corrompt pas la source", async () => {
    const repository = depot();
    const premiere = await repository.listMedias();
    premiere[0]!.titre = "Titre trafiqué";
    premiere.pop();

    const seconde = await repository.listMedias();
    expect(seconde[0]!.titre).not.toBe("Titre trafiqué");
    expect(seconde).toHaveLength(premiere.length + 1);
  });
});

describe("import par le contrat", () => {
  it("range le lot en tête de liste, dans l'ordre déposé", async () => {
    const repository = depot();
    const avant = await repository.listMedias();

    const crees = await repository.importMedias([
      saisieImport(),
      saisieImport({
        nomFichier: "devis-mobilier.pdf",
        mimeType: "application/pdf",
        tailleOctets: 240_000,
        largeur: null,
        hauteur: null,
        altText: null,
      }),
    ]);

    expect(crees.map((media) => media.nomFichier)).toEqual(["meuble-chene.webp", "devis-mobilier.pdf"]);
    const apres = await repository.listMedias();
    expect(apres).toHaveLength(avant.length + 2);
    // Les deux arrivées occupent la tête de liste ; à horodatage égal, c'est le
    // nom qui départage (M10), pas l'ordre de dépôt.
    expect(new Set(apres.slice(0, 2).map((media) => media.id))).toEqual(
      new Set(crees.map((media) => media.id))
    );
  });

  it("n'annonce pas d'URL publique pour un fichier que rien ne stocke encore", async () => {
    const [cree] = await depot().importMedias([saisieImport()]);

    expect(cree?.publicUrl).toBeNull();
    expect(cree?.statut).toBe("READY");
    expect(cree?.nbUtilisations).toBe(0);
  });

  it("refuse le lot entier en nommant le fichier fautif, sans rien écrire", async () => {
    const repository = depot();
    const avant = await repository.listMedias();

    const echec = repository.importMedias([
      saisieImport(),
      saisieImport({ nomFichier: "archive.zip", mimeType: "application/zip", tailleOctets: 1_200 }),
    ]);

    await expect(echec).rejects.toBeInstanceOf(ErreurRepository);
    await expect(echec).rejects.toThrow(/archive\.zip/);
    expect(await repository.listMedias()).toHaveLength(avant.length);
  });
});

describe("modification par le contrat", () => {
  it("enregistre les métadonnées sans toucher au fichier", async () => {
    const repository = depot();
    const avant = await parNomFichier(repository, "macro-padouk.webp");

    const apres = await repository.updateMedia(avant.id, {
      titre: "Padouk — veinure",
      altText: "Macro du grain d'une pièce de padouk rouge sombre.",
      legende: null,
      dossier: "essences",
      pointFocalX: 0.4,
      pointFocalY: 0.6,
    });

    expect(apres.titre).toBe("Padouk — veinure");
    expect(apres.pointFocalY).toBe(0.6);
    expect(apres.storageKey).toBe(avant.storageKey);
    expect(apres.tailleOctets).toBe(avant.tailleOctets);
    expect(apres.mimeType).toBe(avant.mimeType);
  });

  it("refuse de retirer l'alternative d'une image : elle devient inaccessible", async () => {
    const repository = depot();
    const cible = await parNomFichier(repository, "macro-iroko.webp");

    const echec = repository.updateMedia(cible.id, saisieEdition({ titre: "Iroko" }));

    await expect(echec).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(echec).rejects.toThrow(/alternatif/);
  });

  it("distingue un identifiant mal formé d'un média inconnu", async () => {
    const repository = depot();

    await expect(repository.updateMedia("pas-un-uuid", saisieEdition())).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(
      repository.updateMedia("c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8fff", saisieEdition())
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("archivage par le contrat", () => {
  it("refuse un média encore utilisé, en donnant le compte", async () => {
    const repository = depot();
    const cible = await parNomFichier(repository, "bibliotheque-ebene.webp");
    expect(cible.nbUtilisations).toBeGreaterThan(0);

    const echec = repository.archiveMedia(cible.id);

    await expect(echec).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(echec).rejects.toThrow(new RegExp(String(cible.nbUtilisations)));
  });

  it("archive un média inutilisé sans le sortir de la bibliothèque", async () => {
    const repository = depot();
    const cible = await parNomFichier(repository, "macro-iroko.webp");

    const archive = await repository.archiveMedia(cible.id);

    expect(archive.statut).toBe("ARCHIVED");
    expect(archive.supprimeLe).not.toBeNull();
    expect((await parNomFichier(repository, "macro-iroko.webp")).supprimeLe).not.toBeNull();
  });

  it("ne rend jamais une erreur qui ne soit pas du catalogue du transport", async () => {
    await expect(depot().archiveMedia("inconnu")).rejects.toBeInstanceOf(ErreurRepository);
  });
});

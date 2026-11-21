import { beforeEach, describe, expect, it } from "vitest";

import { ErreurRepository } from "../erreur-repository";
import { ContenusEnMemoire } from "../contenus-en-memoire";

import type { DependancesContenus } from "../contenus-en-memoire";
import type { Contenu, SaisieCreationContenu, SaisieContenu } from "@/schemas/contenu";

const SECTION_A = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const SECTION_B = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02";
const CATEGORIE_A = "a1b2c3d4-1111-4aaa-8aaa-111111111111";
const CATEGORIE_B = "b1b2c3d4-1111-4bbb-8bbb-111111111111";
const MEDIA_IMAGE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01";
const MEDIA_PDF = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d";
const MEDIA_ARCHIVE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0e";

function contenu(partiel: Partial<Contenu> = {}): Contenu {
  return {
    id: "0c1e2d3a-0001-4b5c-8d9e-000000000001",
    sectionId: SECTION_A,
    categorieId: null,
    type: "ARTICLE",
    slug: "premier-contenu",
    titre: "Premier contenu",
    extrait: null,
    contenu: null,
    couvertureMediaId: null,
    statut: "BROUILLON",
    publieLe: null,
    seoTitre: null,
    seoDescription: null,
    creeLe: "2026-09-01T08:00:00.000Z",
    misAJourLe: "2026-09-10T08:00:00.000Z",
    supprimeLe: null,
    ...partiel,
  };
}

function saisie(partiel: Partial<SaisieContenu> = {}): SaisieContenu {
  return {
    sectionId: SECTION_A,
    categorieId: null,
    titre: "Nouveau contenu",
    slug: "nouveau-contenu",
    extrait: null,
    contenu: null,
    couvertureMediaId: null,
    seoTitre: null,
    seoDescription: null,
    ...partiel,
  };
}

function creation(partiel: Partial<SaisieCreationContenu> = {}): SaisieCreationContenu {
  return { ...saisie(), type: "ARTICLE", ...partiel };
}

/** Dépendances inter-entités : des stubs, pour tester le magasin seul. */
function dependances(partiel: Partial<DependancesContenus> = {}): DependancesContenus {
  return {
    sectionExiste: (id) => id === SECTION_A || id === SECTION_B,
    categorieDeSection: (sectionId, categorieId) =>
      (sectionId === SECTION_A && categorieId === CATEGORIE_A) ||
      (sectionId === SECTION_B && categorieId === CATEGORIE_B),
    mediaPourCouverture: (id) => {
      if (id === MEDIA_PDF) return { mimeType: "application/pdf", statut: "READY" };
      if (id === MEDIA_ARCHIVE) return { mimeType: "image/webp", statut: "ARCHIVED" };
      if (id === MEDIA_IMAGE) return { mimeType: "image/webp", statut: "READY" };
      return null;
    },
    ajusterUtilisation: () => {},
    ...partiel,
  };
}

/** Raccourci : le code d'une erreur, ou « aucune » — lisible dans les assertions. */
function codeDe(promesse: Promise<unknown>): Promise<string> {
  return promesse.then(
    () => "aucune",
    (cause: unknown) => (cause instanceof ErreurRepository ? cause.code : "inconnu")
  );
}

describe("ContenusEnMemoire", () => {
  let ajustements: Array<{ mediaId: string; delta: number }>;
  let magasin: ContenusEnMemoire;

  beforeEach(() => {
    ajustements = [];
    magasin = new ContenusEnMemoire(
      [
        contenu({ id: "0c1e2d3a-0001-4b5c-8d9e-000000000001", titre: "B", slug: "premier-contenu", misAJourLe: "2026-09-01T08:00:00.000Z" }),
        contenu({ id: "0c1e2d3a-0002-4b5c-8d9e-000000000002", titre: "A", slug: "deuxieme-contenu", misAJourLe: "2026-10-01T08:00:00.000Z" }),
      ],
      dependances({
        ajusterUtilisation: (mediaId, delta) => {
          ajustements.push({ mediaId, delta });
        },
      })
    );
  });

  describe("lister", () => {
    it("trie la dernière modification d'abord et rend des copies", async () => {
      const lus = await magasin.lister();
      expect(lus.map((item) => item.titre)).toEqual(["A", "B"]);

      lus[0]!.titre = "modifié par l'appelant";
      expect((await magasin.lister())[0]!.titre).toBe("A");
    });
  });

  describe("creer", () => {
    it("crée un brouillon, jamais un publié", async () => {
      const cree = await magasin.creer(creation());
      expect(cree.statut).toBe("BROUILLON");
      expect(cree.publieLe).toBeNull();
      expect(cree.supprimeLe).toBeNull();
      expect(cree.creeLe).toBe(cree.misAJourLe);
      expect(cree.type).toBe("ARTICLE");
      expect(await magasin.lister()).toHaveLength(3);
    });

    it("refuse une saisie invalide", async () => {
      await expect(codeDe(magasin.creer({ ...creation(), titre: "" }))).resolves.toBe(
        "VALIDATION_ERROR"
      );
      await expect(codeDe(magasin.creer({ ...creation(), type: "PAGE" }))).resolves.toBe(
        "VALIDATION_ERROR"
      );
    });

    it("refuse une section inconnue, une catégorie d'une autre section, une couverture inconnue", async () => {
      await expect(
        codeDe(magasin.creer(creation({ sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a09" })))
      ).resolves.toBe("VALIDATION_ERROR");
      await expect(
        codeDe(magasin.creer(creation({ categorieId: CATEGORIE_B })))
      ).resolves.toBe("VALIDATION_ERROR");
      await expect(
        codeDe(
          magasin.creer(creation({ couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c99" }))
        )
      ).resolves.toBe("VALIDATION_ERROR");
    });

    it("refuse une couverture qui n'est pas une image prête", async () => {
      await expect(codeDe(magasin.creer(creation({ couvertureMediaId: MEDIA_PDF })))).resolves.toBe(
        "VALIDATION_ERROR"
      );
      await expect(
        codeDe(magasin.creer(creation({ couvertureMediaId: MEDIA_ARCHIVE })))
      ).resolves.toBe("VALIDATION_ERROR");
    });

    it("refuse une adresse déjà prise dans la même section, en nommant l'occupant", async () => {
      await expect(
        magasin.creer(creation({ slug: "premier-contenu" }))
      ).rejects.toThrow(/Premier contenu|« B »/);
      await expect(codeDe(magasin.creer(creation({ slug: "premier-contenu" })))).resolves.toBe(
        "CONFLICT"
      );
    });

    it("accepte la même adresse dans une autre section", async () => {
      const cree = await magasin.creer(creation({ sectionId: SECTION_B, slug: "premier-contenu" }));
      expect(cree.slug).toBe("premier-contenu");
    });

    it("compte un usage quand une couverture est posée, aucun sinon", async () => {
      await magasin.creer(creation({ couvertureMediaId: MEDIA_IMAGE }));
      expect(ajustements).toEqual([{ mediaId: MEDIA_IMAGE, delta: 1 }]);

      ajustements = [];
      await magasin.creer(creation({ slug: "sans-couverture" }));
      expect(ajustements).toEqual([]);
    });
  });

  describe("modifier", () => {
    it("enregistre les champs éditables sans toucher au type, au statut ni à la création", async () => {
      const avant = (await magasin.lister())[1]!;
      const modifie = await magasin.modifier(avant.id, saisie({ titre: "Titre corrigé", slug: "titre-corrige" }));

      expect(modifie.titre).toBe("Titre corrigé");
      expect(modifie.slug).toBe("titre-corrige");
      expect(modifie.type).toBe(avant.type);
      expect(modifie.statut).toBe(avant.statut);
      expect(modifie.creeLe).toBe(avant.creeLe);
      expect(modifie.misAJourLe > avant.misAJourLe).toBe(true);
    });

    it("refuse un identifiant mal formé et un contenu inconnu", async () => {
      await expect(codeDe(magasin.modifier("x", saisie()))).resolves.toBe("VALIDATION_ERROR");
      await expect(
        codeDe(magasin.modifier("0c1e2d3a-0009-4b5c-8d9e-000000000009", saisie()))
      ).resolves.toBe("NOT_FOUND");
    });

    it("refuse de modifier un contenu archivé", async () => {
      const archive = contenu({
        id: "0c1e2d3a-0003-4b5c-8d9e-000000000003",
        statut: "ARCHIVE",
        supprimeLe: "2026-10-01T08:00:00.000Z",
      });
      const local = new ContenusEnMemoire([archive], dependances());
      await expect(codeDe(local.modifier(archive.id, saisie()))).resolves.toBe("CONFLICT");
    });

    it("vérifie l'unicité dans la section d'arrivée, sans se compter soi-même", async () => {
      const cible = (await magasin.lister())[0]!;
      await expect(
        codeDe(magasin.modifier(cible.id, saisie({ slug: cible.slug })))
      ).resolves.toBe("aucune");

      await expect(
        codeDe(
          magasin.modifier(cible.id, saisie({ sectionId: SECTION_B, slug: cible.slug }))
        )
      ).resolves.toBe("aucune");

      const local = new ContenusEnMemoire(
        [
          contenu({ id: "0c1e2d3a-0001-4b5c-8d9e-000000000001", slug: "un", titre: "Un" }),
          contenu({ id: "0c1e2d3a-0002-4b5c-8d9e-000000000002", slug: "deux", titre: "Deux" }),
        ],
        dependances()
      );
      await expect(
        codeDe(local.modifier("0c1e2d3a-0001-4b5c-8d9e-000000000001", saisie({ slug: "deux" })))
      ).resolves.toBe("CONFLICT");
    });

    it("ajuste les usages quand la couverture change, disparaît ou reste", async () => {
      const source = contenu({ couvertureMediaId: MEDIA_IMAGE });
      const local = new ContenusEnMemoire(
        [source],
        dependances({
          ajusterUtilisation: (mediaId, delta) => {
            ajustements.push({ mediaId, delta });
          },
        })
      );

      await local.modifier(source.id, saisie({ couvertureMediaId: MEDIA_IMAGE }));
      expect(ajustements).toEqual([]);

      await local.modifier(source.id, saisie({ couvertureMediaId: null }));
      expect(ajustements).toEqual([{ mediaId: MEDIA_IMAGE, delta: -1 }]);

      ajustements = [];
      await local.modifier(source.id, saisie({ couvertureMediaId: MEDIA_IMAGE }));
      expect(ajustements).toEqual([{ mediaId: MEDIA_IMAGE, delta: 1 }]);
    });

    it("refuse une couverture invalide à l'édition aussi", async () => {
      const cible = (await magasin.lister())[0]!;
      await expect(
        codeDe(magasin.modifier(cible.id, saisie({ couvertureMediaId: MEDIA_PDF })))
      ).resolves.toBe("VALIDATION_ERROR");
    });
  });

  describe("publication", () => {
    it("publie un brouillon valide et horodate la publication", async () => {
      const cible = (await magasin.lister())[0]!;
      const publie = await magasin.publier(cible.id);
      expect(publie.statut).toBe("PUBLIE");
      expect(publie.publieLe).not.toBeNull();
      expect(publie.misAJourLe).toBe(publie.publieLe);
    });

    it("refuse une double publication", async () => {
      const cible = (await magasin.lister())[0]!;
      await magasin.publier(cible.id);
      await expect(codeDe(magasin.publier(cible.id))).resolves.toBe("CONFLICT");
    });

    it("refuse de publier un contenu archivé", async () => {
      // Le titre vide, lui, est déjà refusé par le schéma du DTO : il ne peut
      // pas exister dans le magasin. La règle du domaine le vérifie tout de
      // même, pour le jour où la donnée viendra d'une autre source.
      const archive = contenu({
        id: "0c1e2d3a-0003-4b5c-8d9e-000000000003",
        statut: "ARCHIVE",
        supprimeLe: "2026-10-01T08:00:00.000Z",
      });
      const local = new ContenusEnMemoire([archive], dependances());
      await expect(codeDe(local.publier(archive.id))).resolves.toBe("CONFLICT");
    });

    it("dépublie un contenu publié et efface la date", async () => {
      const cible = (await magasin.lister())[0]!;
      await magasin.publier(cible.id);
      const depublie = await magasin.depublier(cible.id);
      expect(depublie.statut).toBe("BROUILLON");
      expect(depublie.publieLe).toBeNull();
    });

    it("refuse de dépublier ce qui n'est pas publié", async () => {
      const cible = (await magasin.lister())[0]!;
      await expect(codeDe(magasin.depublier(cible.id))).resolves.toBe("CONFLICT");
    });
  });

  describe("archiver", () => {
    it("archive en douceur, efface la publication et date l'archivage", async () => {
      const cible = (await magasin.lister())[0]!;
      await magasin.publier(cible.id);
      const archive = await magasin.archiver(cible.id);
      expect(archive.statut).toBe("ARCHIVE");
      expect(archive.publieLe).toBeNull();
      expect(archive.supprimeLe).not.toBeNull();
      expect(archive.misAJourLe).toBe(archive.supprimeLe);
    });

    it("refuse une double archive", async () => {
      const cible = (await magasin.lister())[0]!;
      await magasin.archiver(cible.id);
      await expect(codeDe(magasin.archiver(cible.id))).resolves.toBe("CONFLICT");
    });

    it("ne libère pas la couverture : la référence subsiste", async () => {
      const source = contenu({ couvertureMediaId: MEDIA_IMAGE });
      const local = new ContenusEnMemoire(
        [source],
        dependances({
          ajusterUtilisation: (mediaId, delta) => {
            ajustements.push({ mediaId, delta });
          },
        })
      );
      await local.archiver(source.id);
      expect(ajustements).toEqual([]);
    });
  });
});

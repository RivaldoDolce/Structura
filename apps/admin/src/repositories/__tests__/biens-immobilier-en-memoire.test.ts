import { beforeEach, describe, expect, it, vi } from "vitest";

import { BiensImmobilierEnMemoire, type DependancesBiens } from "../biens-immobilier-en-memoire";

import type { SaisieBien, SaisieCreationBien } from "@/schemas/immobilier";

const IMAGE_COUVERTURE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07";
const IMAGE_GALERIE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0c";
const DOCUMENT_PRET = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d";
const DOCUMENT_ARCHIVE = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0e";

const MEDIAS: Record<string, { mimeType: string; statut: string }> = {
  [IMAGE_COUVERTURE]: { mimeType: "image/webp", statut: "READY" },
  [IMAGE_GALERIE]: { mimeType: "image/webp", statut: "READY" },
  [DOCUMENT_PRET]: { mimeType: "application/pdf", statut: "READY" },
  [DOCUMENT_ARCHIVE]: { mimeType: "application/pdf", statut: "ARCHIVED" },
};

const usages = new Map<string, number>();

function dependances(): DependancesBiens {
  usages.clear();
  return {
    mediaPourImage: (id) => MEDIAS[id] ?? null,
    mediaPourDocument: (id) => MEDIAS[id] ?? null,
    ajusterUtilisation: (id, delta) => {
      usages.set(id, (usages.get(id) ?? 0) + delta);
    },
  };
}

function saisieValide(overrides: Partial<SaisieBien> = {}): SaisieBien {
  return {
    titre: "Appartement T3 centre-ville",
    typeTransaction: "VENTE",
    localisation: "Dakar, Plateau",
    quartier: "Plateau",
    prixFcfa: 45_000_000,
    surfaceM2: 85,
    nbPieces: 4,
    nbChambres: 3,
    description: "Bel appartement traversant.",
    documentsJuridiques: [],
    couvertureMediaId: IMAGE_COUVERTURE,
    galerie: [],
    ...overrides,
  };
}

function saisieCreationValide(
  overrides: Partial<SaisieCreationBien> = {}
): SaisieCreationBien {
  return {
    ...saisieValide(),
    reference: "IM-TEST-01",
    ...overrides,
  };
}

describe("Magasin des biens immobiliers", () => {
  beforeEach(() => {
    usages.clear();
  });

  it("crée un bien en brouillon et ajuste les usages médias", async () => {
    const magasin = new BiensImmobilierEnMemoire([], dependances());
    const bien = await magasin.creer(saisieCreationValide());

    expect(bien.statut).toBe("BROUILLON");
    expect(bien.reference).toBe("IM-TEST-01");
    expect(bien.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(usages.get(IMAGE_COUVERTURE)).toBe(1);
  });

  it("refuse une référence déjà prise", async () => {
    const magasin = new BiensImmobilierEnMemoire([], dependances());
    await magasin.creer(saisieCreationValide());
    await expect(
      magasin.creer(saisieCreationValide())
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("refuse une couverture absente de la médiathèque", async () => {
    const magasin = new BiensImmobilierEnMemoire([], dependances());
    await expect(
      magasin.creer(saisieCreationValide({ couvertureMediaId: "inconnu" }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("refuse un document juridique archivé", async () => {
    const magasin = new BiensImmobilierEnMemoire([], dependances());
    await expect(
      magasin.creer(saisieCreationValide({ documentsJuridiques: [DOCUMENT_ARCHIVE] }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("refuse un doublon de document juridique", async () => {
    const magasin = new BiensImmobilierEnMemoire([], dependances());
    await expect(
      magasin.creer(
        saisieCreationValide({ documentsJuridiques: [DOCUMENT_PRET, DOCUMENT_PRET] })
      )
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("publie un bien valide et horodate", async () => {
    const magasin = new BiensImmobilierEnMemoire([], dependances());
    const bien = await magasin.creer(saisieCreationValide());
    const publie = await magasin.publier(bien.id);

    expect(publie.statut).toBe("PUBLIE");
    expect(publie.publieLe).not.toBeNull();
  });

  it("refuse de publier sans couverture", async () => {
    const magasin = new BiensImmobilierEnMemoire([], dependances());
    const bien = await magasin.creer(
      saisieCreationValide({ couvertureMediaId: null })
    );
    await expect(magasin.publier(bien.id)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("dépublie et réarchive", async () => {
    const magasin = new BiensImmobilierEnMemoire([], dependances());
    const bien = await magasin.creer(saisieCreationValide());
    const publie = await magasin.publier(bien.id);
    const depublie = await magasin.depublier(publie.id);
    const archive = await magasin.archiver(depublie.id);

    expect(depublie.statut).toBe("BROUILLON");
    expect(depublie.publieLe).toBeNull();
    expect(archive.statut).toBe("ARCHIVE");
    expect(archive.supprimeLe).not.toBeNull();
  });

  it("refuse de modifier un bien archivé", async () => {
    const magasin = new BiensImmobilierEnMemoire([], dependances());
    const bien = await magasin.creer(saisieCreationValide());
    const archive = await magasin.archiver(bien.id);

    await expect(
      magasin.modifier(archive.id, saisieValide())
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("liste triée par dernière modification puis titre", async () => {
    vi.useFakeTimers();
    try {
      const magasin = new BiensImmobilierEnMemoire([], dependances());
      vi.setSystemTime(new Date("2026-10-20T09:00:00.000Z"));
      const a = await magasin.creer(
        saisieCreationValide({ titre: "Appartement A", reference: "IM-TEST-A" })
      );
      vi.setSystemTime(new Date("2026-10-20T09:01:00.000Z"));
      const b = await magasin.creer(
        saisieCreationValide({ titre: "Villa B", reference: "IM-TEST-B" })
      );

      const liste = await magasin.lister();
      expect(liste.map((bien) => bien.reference)).toEqual([b.reference, a.reference]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("ajuste les usages lors du changement de couverture", async () => {
    const magasin = new BiensImmobilierEnMemoire([], dependances());
    const bien = await magasin.creer(
      saisieCreationValide({ couvertureMediaId: IMAGE_COUVERTURE })
    );
    await magasin.modifier(bien.id, {
      ...saisieValide(),
      couvertureMediaId: IMAGE_GALERIE,
    });

    expect(usages.get(IMAGE_COUVERTURE)).toBe(0);
    expect(usages.get(IMAGE_GALERIE)).toBe(1);
  });
});
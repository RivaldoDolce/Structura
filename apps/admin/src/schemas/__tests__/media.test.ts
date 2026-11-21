import { describe, expect, it } from "vitest";

import {
  FILTRES_VIDES,
  schemaFiltresMedias,
  schemaMediaAsset,
  schemaSaisieEditionMedia,
  schemaSaisieImportMedia,
} from "../media";

/**
 * Frontières de la médiathèque.
 *
 * Toute donnée — fixture, réponse de transport, saisie d'écran — passe par ces
 * schémas avant d'atteindre un rendu : une image de démonstration corrompue
 * casse un test, elle ne s'affiche jamais à moitié dans une grille.
 */
const ACTIF_VALIDE = {
  id: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f601",
  storageKey: "medias/atelier/console-iroko.webp",
  publicUrl: "/demo-medias/console-iroko.webp",
  nomFichier: "console-iroko.webp",
  mimeType: "image/webp",
  tailleOctets: 26582,
  largeur: 864,
  hauteur: 1152,
  altText: "Console en iroko massif dans l'atelier.",
  titre: "Console iroko",
  legende: null,
  dossier: "atelier",
  pointFocalX: null,
  pointFocalY: null,
  statut: "READY",
  nbUtilisations: 0,
  creeLe: "2026-10-01T09:00:00.000Z",
  misAJourLe: "2026-10-01T09:00:00.000Z",
  supprimeLe: null,
};

describe("DTO MediaAsset", () => {
  it("accepte un actif complet", () => {
    expect(schemaMediaAsset.safeParse(ACTIF_VALIDE).success).toBe(true);
  });

  it("accepte un document sans dimension ni alternative", () => {
    const document = {
      ...ACTIF_VALIDE,
      mimeType: "application/pdf",
      publicUrl: null,
      largeur: null,
      hauteur: null,
      altText: null,
      dossier: "plans",
    };
    expect(schemaMediaAsset.safeParse(document).success).toBe(true);
  });

  it("refuse un statut inventé", () => {
    const resultat = schemaMediaAsset.safeParse({ ...ACTIF_VALIDE, statut: "EN_ATTENTE" });
    expect(resultat.success).toBe(false);
  });

  it("refuse un poids négatif ou fractionnaire", () => {
    expect(schemaMediaAsset.safeParse({ ...ACTIF_VALIDE, tailleOctets: -1 }).success).toBe(false);
    expect(schemaMediaAsset.safeParse({ ...ACTIF_VALIDE, tailleOctets: 12.5 }).success).toBe(false);
  });

  it("refuse une image sans texte alternatif", () => {
    const resultat = schemaMediaAsset.safeParse({ ...ACTIF_VALIDE, altText: null });
    expect(resultat.success).toBe(false);
    if (!resultat.success) {
      expect(resultat.error.issues[0]?.path).toEqual(["altText"]);
    }
  });

  it("refuse un point focal à moitié posé ou hors bornes", () => {
    expect(schemaMediaAsset.safeParse({ ...ACTIF_VALIDE, pointFocalX: 0.5 }).success).toBe(false);
    expect(
      schemaMediaAsset.safeParse({ ...ACTIF_VALIDE, pointFocalX: 1.4, pointFocalY: 0.5 }).success
    ).toBe(false);
    expect(
      schemaMediaAsset.safeParse({ ...ACTIF_VALIDE, pointFocalX: 0.5, pointFocalY: 0.5 }).success
    ).toBe(true);
  });

  it("refuse un dossier à la convention cassée", () => {
    expect(schemaMediaAsset.safeParse({ ...ACTIF_VALIDE, dossier: "Atelier" }).success).toBe(false);
    expect(schemaMediaAsset.safeParse({ ...ACTIF_VALIDE, dossier: "chantiers/2026" }).success).toBe(
      true
    );
  });
});

describe("saisie d'import", () => {
  it("accepte une image avec son alternative", () => {
    const resultat = schemaSaisieImportMedia.safeParse({
      nomFichier: "console-iroko.webp",
      mimeType: "image/webp",
      tailleOctets: 26582,
      largeur: 864,
      hauteur: 1152,
      altText: "Console en iroko massif.",
      dossier: "atelier",
    });
    expect(resultat.success).toBe(true);
  });

  it("accepte un document sans alternative ni dimension", () => {
    const resultat = schemaSaisieImportMedia.safeParse({
      nomFichier: "devis-type.pdf",
      mimeType: "application/pdf",
      tailleOctets: 486400,
      largeur: null,
      hauteur: null,
      altText: null,
      dossier: null,
    });
    expect(resultat.success).toBe(true);
  });

  it("refuse un format non pris en charge", () => {
    const resultat = schemaSaisieImportMedia.safeParse({
      nomFichier: "archive.zip",
      mimeType: "application/zip",
      tailleOctets: 1200,
      largeur: null,
      hauteur: null,
      altText: null,
      dossier: null,
    });
    expect(resultat.success).toBe(false);
  });

  it("refuse une image sans alternative, en désignant le champ", () => {
    const resultat = schemaSaisieImportMedia.safeParse({
      nomFichier: "console-iroko.webp",
      mimeType: "image/webp",
      tailleOctets: 26582,
      largeur: 864,
      hauteur: 1152,
      altText: null,
      dossier: null,
    });
    expect(resultat.success).toBe(false);
    if (!resultat.success) {
      expect(resultat.error.issues.some((probleme) => probleme.path[0] === "altText")).toBe(true);
    }
  });

  it("refuse un fichier vide ou de poids inconnu", () => {
    expect(
      schemaSaisieImportMedia.safeParse({
        nomFichier: "vide.png",
        mimeType: "image/png",
        tailleOctets: 0,
        largeur: null,
        hauteur: null,
        altText: "Vide.",
        dossier: null,
      }).success
    ).toBe(false);
  });

  it("refuse une dimension posée à moitié", () => {
    expect(
      schemaSaisieImportMedia.safeParse({
        nomFichier: "console-iroko.webp",
        mimeType: "image/webp",
        tailleOctets: 26582,
        largeur: 864,
        hauteur: null,
        altText: "Console en iroko.",
        dossier: null,
      }).success
    ).toBe(false);
  });
});

describe("saisie d'édition", () => {
  it("accepte des métadonnées vides : vider un titre est un droit", () => {
    const resultat = schemaSaisieEditionMedia.safeParse({
      titre: null,
      altText: null,
      legende: null,
      dossier: null,
      pointFocalX: null,
      pointFocalY: null,
    });
    expect(resultat.success).toBe(true);
  });

  it("refuse un titre ou une légende vides mais présents", () => {
    expect(
      schemaSaisieEditionMedia.safeParse({
        titre: "  ",
        altText: null,
        legende: null,
        dossier: null,
        pointFocalX: null,
        pointFocalY: null,
      }).success
    ).toBe(false);
  });

  it("refuse un point focal hors bornes et une légende trop longue", () => {
    expect(
      schemaSaisieEditionMedia.safeParse({
        titre: null,
        altText: null,
        legende: "x".repeat(301),
        dossier: null,
        pointFocalX: null,
        pointFocalY: null,
      }).success
    ).toBe(false);
    expect(
      schemaSaisieEditionMedia.safeParse({
        titre: null,
        altText: null,
        legende: null,
        dossier: null,
        pointFocalX: 1.2,
        pointFocalY: 0.4,
      }).success
    ).toBe(false);
  });
});

describe("filtres de la grille", () => {
  it("accepte le filtre vierge", () => {
    expect(schemaFiltresMedias.safeParse(FILTRES_VIDES).success).toBe(true);
  });

  it("refuse une nature inconnue", () => {
    expect(
      schemaFiltresMedias.safeParse({ ...FILTRES_VIDES, nature: "video" }).success
    ).toBe(false);
  });

  it("accepte une recherche vide et un dossier absent", () => {
    expect(
      schemaFiltresMedias.safeParse({
        recherche: "",
        nature: null,
        dossier: null,
        archives: true,
      }).success
    ).toBe(true);
  });
});

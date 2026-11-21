import { describe, expect, it, vi } from "vitest";

import { alternativeProposee, bloque, preparerLignes, saisieDe } from "../preparation-import";

import { schemaSaisieImportMedia } from "@/schemas/media";

import type { FichierDepose, LireDimensions } from "../preparation-import";

/**
 * Préparation d'un lot déposé.
 *
 * Cette fonction prépare le terrain, elle n'importait rien : le service reste
 * le seul juge d'un dépôt. Elle décide donc de trois choses que l'écran ne peut
 * pas décider seul — le refus d'un fichier inadmissible, les dimensions réelles
 * d'une image, et le texte alternatif proposé depuis le nom du fichier (M2, une
 * proposition éditable, jamais une invention).
 */
function image(overrides: Partial<FichierDepose> = {}): FichierDepose {
  return {
    nomFichier: "console-iroko-2.webp",
    mimeType: "image/webp",
    tailleOctets: 26_582,
    ...overrides,
  };
}

function document_(overrides: Partial<FichierDepose> = {}): FichierDepose {
  return {
    nomFichier: "devis-bardage.pdf",
    mimeType: "application/pdf",
    tailleOctets: 240_000,
    ...overrides,
  };
}

/** Mesure factice : aucune image n'est réellement décodée en test. */
const mesure: LireDimensions = vi.fn(async () => ({ largeur: 1200, hauteur: 900 }));

describe("alternativeProposee", () => {
  it("propose le nom du fichier, lisible, extension retirée", () => {
    expect(alternativeProposee("console-iroko-2.webp")).toBe("Console iroko 2");
    expect(alternativeProposee("table-reunion_salle-bois.PNG")).toBe("Table reunion salle bois");
    expect(alternativeProposee("Coulage dalle.jpeg")).toBe("Coulage dalle");
    expect(alternativeProposee("plan-masse.pdf")).toBe("Plan masse");
  });

  it("conserve les accents et n'invente rien quand le nom est vide", () => {
    expect(alternativeProposee("chêne-muret.png")).toBe("Chêne muret");
    expect(alternativeProposee("")).toBe("");
    expect(alternativeProposee(".webp")).toBe("");
  });
});

describe("preparerLignes", () => {
  it("conserve le refus d'un fichier inadmissible, sans lui inventer des dimensions", async () => {
    const [ligne] = await preparerLignes(
      [image({ nomFichier: "archive.zip", mimeType: "application/zip", tailleOctets: 1_200 })],
      mesure
    );

    expect(ligne?.refus).toMatch(/non pris en charge/);
    expect(ligne?.largeur).toBeNull();
    expect(ligne?.hauteur).toBeNull();
    expect(mesure).not.toHaveBeenCalled();
  });

  it("lit les dimensions réelles d'une image", async () => {
    const [ligne] = await preparerLignes([image()], mesure);

    expect(ligne?.largeur).toBe(1200);
    expect(ligne?.hauteur).toBe(900);
    expect(ligne?.refus).toBeNull();
    expect(mesure).toHaveBeenCalledTimes(1);
  });

  it("laisse un document sans dimension : il n'en a pas d'intrinsèque (M3)", async () => {
    const [ligne] = await preparerLignes([document_()], mesure);

    expect(ligne?.largeur).toBeNull();
    expect(ligne?.hauteur).toBeNull();
    expect(ligne?.altText).toBe("");
    expect(mesure).not.toHaveBeenCalled();
  });

  it("survit à une image que le navigateur ne sait pas mesurer", async () => {
    const [ligne] = await preparerLignes([image()], async () => null);

    expect(ligne?.refus).toBeNull();
    expect(ligne?.largeur).toBeNull();
    expect(ligne?.hauteur).toBeNull();
  });

  it("garde chaque ligne distincte, même à nom identique", async () => {
    const lignes = await preparerLignes([image(), image({ nomFichier: "croquis.webp" })], mesure);

    expect(lignes).toHaveLength(2);
    expect(lignes[0]?.cle).not.toBe(lignes[1]?.cle);
  });

  it("pré-remplit l'alternative d'une image depuis son nom", async () => {
    const [ligne] = await preparerLignes([image()], mesure);
    expect(ligne?.altText).toBe("Console iroko 2");
  });
});

describe("bloque", () => {
  it("bloque une image sans alternative : elle serait inaccessible (M2)", async () => {
    const [ligne] = await preparerLignes([image()], mesure);
    const sansAlt = { ...ligne!, altText: "   " };

    expect(bloque(sansAlt)).toMatch(/alternatif/);
    expect(bloque(ligne!)).toBeNull();
  });

  it("n'exige jamais d'alternative pour un document", async () => {
    const [ligne] = await preparerLignes([document_()], mesure);

    expect(bloque(ligne!)).toBeNull();
  });

  it("bloque un dossier mal formé, en disant la convention", async () => {
    const [ligne] = await preparerLignes([image()], mesure);

    expect(bloque({ ...ligne!, dossier: "Atelier" })).toMatch(/minuscules/);
    expect(bloque({ ...ligne!, dossier: "" })).toBeNull();
  });

  it("conserve le motif d'un fichier refusé : il ne se corrige pas en saisie", async () => {
    const [ligne] = await preparerLignes(
      [image({ nomFichier: "archive.zip", mimeType: "application/zip" })],
      mesure
    );

    expect(bloque(ligne!)).toMatch(/non pris en charge/);
  });
});

describe("saisieDe", () => {
  it("produit une saisie d'import complète pour une image", async () => {
    const [ligne] = await preparerLignes([image()], mesure);

    expect(saisieDe({ ...ligne!, dossier: " atelier " })).toEqual({
      nomFichier: "console-iroko-2.webp",
      mimeType: "image/webp",
      tailleOctets: 26_582,
      largeur: 1200,
      hauteur: 900,
      altText: "Console iroko 2",
      dossier: "atelier",
    });
  });

  it("traduit un dossier vide par la racine, et une alternative vide par l'absence", async () => {
    const [ligne] = await preparerLignes([document_()], mesure);

    expect(saisieDe({ ...ligne!, dossier: "", altText: "  " })).toEqual({
      nomFichier: "devis-bardage.pdf",
      mimeType: "application/pdf",
      tailleOctets: 240_000,
      largeur: null,
      hauteur: null,
      altText: null,
      dossier: null,
    });
  });

  it("passe la validation de schéma pour un lot admissible", async () => {
    const lignes = await preparerLignes([image(), document_()], mesure);
    const saisies = lignes.map(saisieDe);

    expect(lignes.every((ligne) => bloque(ligne) === null)).toBe(true);
    expect(schemaSaisieImportMedia.array().safeParse(saisies).success).toBe(true);
  });
});
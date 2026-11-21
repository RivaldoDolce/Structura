import { describe, expect, it } from "vitest";

import {
  LONGUEUR_ALT_MAX,
  LONGUEUR_LEGENDE_MAX,
  LONGUEUR_TITRE_MAX,
  TAILLE_MAX_DOCUMENT,
  TAILLE_MAX_IMAGE,
  altRequis,
  cleStockage,
  compterParNature,
  dossiersPresents,
  erreursEdition,
  estMimeAutorise,
  etiquetteFormat,
  extensionDe,
  extensionsDe,
  filtrerMedias,
  formatOctets,
  formatPointFocal,
  natureDe,
  poidsTotal,
  pointFocalValide,
  raisonRefusAlt,
  raisonRefusArchivage,
  raisonRefusFichier,
  tailleMaxPour,
  trierMedias,
} from "../media";
import { FILTRES_VIDES } from "@/schemas/media";
import type { FiltresMedias, MediaAsset, SaisieEditionMedia } from "@/schemas/media";

/**
 * Règles métier de la médiathèque, testées sans interface.
 *
 * « Ce fichier peut-il entrer ? », « ce média peut-il être retiré ? » et
 * « quels actifs la grille montre-t-elle ? » doivent répondre pareil pour
 * l'écran, pour le dépôt mock et, demain, pour le service API.
 */
function media(overrides: Partial<MediaAsset> = {}): MediaAsset {
  return {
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
    ...overrides,
  };
}

function filtres(overrides: Partial<FiltresMedias> = {}): FiltresMedias {
  return { ...FILTRES_VIDES, ...overrides };
}

describe("types et natures de média", () => {
  it("accepte les formats d'image et le PDF, refuse le reste", () => {
    expect(estMimeAutorise("image/webp")).toBe(true);
    expect(estMimeAutorise("application/pdf")).toBe(true);
    expect(estMimeAutorise("application/zip")).toBe(false);
    expect(estMimeAutorise("video/mp4")).toBe(false);
    expect(estMimeAutorise("")).toBe(false);
  });

  it("classe une image et un document, sans deviner au-delà", () => {
    expect(natureDe("image/avif")).toBe("image");
    expect(natureDe("application/pdf")).toBe("document");
    expect(natureDe("text/plain")).toBeNull();
  });

  it("écrit le format tel qu'un opérateur le reconnaît", () => {
    expect(etiquetteFormat("image/webp")).toBe("WebP");
    expect(etiquetteFormat("image/jpeg")).toBe("JPEG");
    expect(etiquetteFormat("image/svg+xml")).toBe("SVG");
    expect(etiquetteFormat("application/pdf")).toBe("PDF");
  });

  it("applique la limite de poids propre à chaque nature", () => {
    expect(tailleMaxPour("image/png")).toBe(TAILLE_MAX_IMAGE);
    expect(tailleMaxPour("application/pdf")).toBe(TAILLE_MAX_DOCUMENT);
    expect(tailleMaxPour("application/zip")).toBeNull();
  });

  it("n'exige une alternative que pour une image informative", () => {
    expect(altRequis("image/png")).toBe(true);
    expect(altRequis("image/svg+xml")).toBe(true);
    expect(altRequis("application/pdf")).toBe(false);
  });
});

describe("nom de fichier et extension", () => {
  it("lit l'extension réelle d'un nom de fichier", () => {
    expect(extensionDe("console-iroko.webp")).toBe("webp");
    expect(extensionDe("table.PNG")).toBe("png");
    expect(extensionDe("sans-extension")).toBeNull();
    expect(extensionDe(".gitignore")).toBeNull();
  });

  it("déclare les extensions attendues par format", () => {
    expect(extensionsDe("image/jpeg")).toEqual(["jpg", "jpeg"]);
    expect(extensionsDe("application/pdf")).toEqual(["pdf"]);
    expect(extensionsDe("video/mp4")).toEqual([]);
  });
});

describe("clé de stockage", () => {
  it("range un actif dans son dossier, ou à la racine de la bibliothèque", () => {
    expect(cleStockage("atelier", "croquis.svg")).toBe("medias/atelier/croquis.svg");
    expect(cleStockage(null, "console-iroko.webp")).toBe("medias/console-iroko.webp");
  });

  it("pose le suffixe de désambiguïsation avant l'extension", () => {
    expect(cleStockage("atelier", "croquis.svg", "-2")).toBe("medias/atelier/croquis-2.svg");
  });

  it("reste juste quand le nom ne porte pas d'extension", () => {
    expect(cleStockage("atelier", "croquis")).toBe("medias/atelier/croquis");
    expect(cleStockage("atelier", "croquis", "-3")).toBe("medias/atelier/croquis-3");
    expect(cleStockage(null, ".gitignore")).toBe("medias/.gitignore");
  });
});

describe("formatage des octets", () => {
  it("reste lisible à toute échelle", () => {
    expect(formatOctets(0)).toBe("0 o");
    expect(formatOctets(900)).toBe("900 o");
    expect(formatOctets(1024)).toBe("1 Ko");
    expect(formatOctets(26582)).toBe("26 Ko");
    expect(formatOctets(910244)).toBe("889 Ko");
    expect(formatOctets(1048576)).toBe("1 Mo");
    expect(formatOctets(1572864)).toBe("1,5 Mo");
    expect(formatOctets(13421772)).toBe("13 Mo");
  });

  it("ne prétend pas connaître un poids absurde", () => {
    expect(formatOctets(-1)).toBe("—");
    expect(formatOctets(Number.NaN)).toBe("—");
  });
});

describe("admission d'un fichier", () => {
  it("accepte un fichier conforme", () => {
    expect(
      raisonRefusFichier({
        nomFichier: "console-iroko.webp",
        mimeType: "image/webp",
        tailleOctets: 26582,
      })
    ).toBeNull();
    expect(
      raisonRefusFichier({
        nomFichier: "devis-type.pdf",
        mimeType: "application/pdf",
        tailleOctets: 486400,
      })
    ).toBeNull();
  });

  it("refuse un format non pris en charge, en le nommant", () => {
    const refus = raisonRefusFichier({
      nomFichier: "archive.zip",
      mimeType: "application/zip",
      tailleOctets: 1200,
    });
    expect(refus).toContain("application/zip");
    expect(refus).toContain("PDF");
  });

  it("refuse un fichier dont le type est indéterminé", () => {
    expect(
      raisonRefusFichier({ nomFichier: "sans-type", mimeType: "", tailleOctets: 1200 })
    ).toContain("indéterminé");
  });

  it("refuse une image au-delà de 10 Mo et un document au-delà de 25 Mo", () => {
    const image = raisonRefusFichier({
      nomFichier: "vue.webp",
      mimeType: "image/webp",
      tailleOctets: TAILLE_MAX_IMAGE + 1,
    });
    expect(image).toContain("10 Mo");

    const document = raisonRefusFichier({
      nomFichier: "dossier.pdf",
      mimeType: "application/pdf",
      tailleOctets: TAILLE_MAX_DOCUMENT + 1,
    });
    expect(document).toContain("25 Mo");
  });

  it("refuse un fichier vide", () => {
    expect(
      raisonRefusFichier({ nomFichier: "vide.png", mimeType: "image/png", tailleOctets: 0 })
    ).toContain("vide");
  });

  it("refuse une extension qui mentirait sur le format réel", () => {
    const refus = raisonRefusFichier({
      nomFichier: "console.png",
      mimeType: "image/webp",
      tailleOctets: 2048,
    });
    expect(refus).toContain(".png");
    expect(refus).toContain("WebP");
  });

  it("ne refuse pas un fichier sans extension quand le format est connu", () => {
    expect(
      raisonRefusFichier({ nomFichier: "capture", mimeType: "image/png", tailleOctets: 2048 })
    ).toBeNull();
  });
});

describe("texte alternatif", () => {
  it("exige une alternative pour une image, jamais une chaîne vide", () => {
    expect(raisonRefusAlt("image/webp", null)).toContain("alternatif");
    expect(raisonRefusAlt("image/webp", "   ")).toContain("alternatif");
    expect(raisonRefusAlt("image/webp", "Console iroko dans l'atelier.")).toBeNull();
  });

  it("n'impose rien à un document", () => {
    expect(raisonRefusAlt("application/pdf", null)).toBeNull();
  });
});

describe("point focal", () => {
  it("accepte un couple normalisé, refuse un couple incohérent", () => {
    expect(pointFocalValide(null, null)).toBe(true);
    expect(pointFocalValide(0, 0)).toBe(true);
    expect(pointFocalValide(1, 1)).toBe(true);
    expect(pointFocalValide(0.4, 0.6)).toBe(true);
    expect(pointFocalValide(-0.1, 0.5)).toBe(false);
    expect(pointFocalValide(0.5, 1.2)).toBe(false);
    expect(pointFocalValide(0.5, null)).toBe(false);
  });

  it("affiche un pourcentage lisible", () => {
    expect(formatPointFocal(0.5)).toBe("50 %");
    expect(formatPointFocal(0)).toBe("0 %");
    expect(formatPointFocal(0.125)).toBe("13 %");
  });
});

describe("erreurs d'édition, champ par champ", () => {
  function edition(overrides: Partial<SaisieEditionMedia> = {}): SaisieEditionMedia {
    return {
      titre: null,
      altText: "Console en iroko massif.",
      legende: null,
      dossier: null,
      pointFocalX: null,
      pointFocalY: null,
      ...overrides,
    };
  }

  it("accepte des métadonnées vides : vider un titre est un droit", () => {
    expect(erreursEdition(edition(), "image/webp")).toEqual({});
  });

  it("signale un texte présent mais vide, champ par champ", () => {
    expect(erreursEdition(edition({ titre: "  " }), "image/webp").titre).toMatch(/vide/);
    expect(erreursEdition(edition({ legende: "  " }), "image/webp").legende).toMatch(/vide/);
  });

  it("interdit de retirer l'alternative d'une image, et l'exige d'un document", () => {
    expect(erreursEdition(edition({ altText: null }), "image/webp").altText).toMatch(/alternatif/);
    expect(erreursEdition(edition({ altText: null }), "application/pdf")).toEqual({});
  });

  it("donne la longueur maximale dans le refus, sans la cacher", () => {
    expect(erreursEdition(edition({ titre: "x".repeat(LONGUEUR_TITRE_MAX + 1) }), "image/webp").titre)
      .toContain(String(LONGUEUR_TITRE_MAX));
    expect(
      erreursEdition(edition({ altText: "x".repeat(LONGUEUR_ALT_MAX + 1) }), "image/webp").altText
    ).toContain(String(LONGUEUR_ALT_MAX));
    expect(
      erreursEdition(edition({ legende: "x".repeat(LONGUEUR_LEGENDE_MAX + 1) }), "image/webp").legende
    ).toContain(String(LONGUEUR_LEGENDE_MAX));
  });

  it("explique la convention du dossier quand elle est cassée", () => {
    expect(erreursEdition(edition({ dossier: "Atelier" }), "image/webp").dossier).toMatch(/minuscules/);
  });

  it("refuse un point focal posé sur un seul axe, ou hors bornes", () => {
    expect(erreursEdition(edition({ pointFocalX: 0.4 }), "image/webp").pointFocal).toMatch(/deux axes/);
    expect(
      erreursEdition(edition({ pointFocalX: 1.4, pointFocalY: 0.5 }), "image/webp").pointFocal
    ).toMatch(/entre 0 et 1/);
  });

  it("ne signale qu'un champ fautif à la fois", () => {
    const fautes = erreursEdition(
      edition({ titre: "  ", altText: null, dossier: "Atelier" }),
      "image/webp"
    );
    expect(Object.keys(fautes).sort()).toEqual(["altText", "dossier", "titre"]);
  });
});

describe("archivage d'un média", () => {
  it("refuse d'archiver un média encore utilisé, en donnant le compte", () => {
    const refus = raisonRefusArchivage({ nbUtilisations: 3, supprimeLe: null });
    expect(refus).toContain("3");
  });

  it("refuse d'archiver deux fois le même média", () => {
    expect(
      raisonRefusArchivage({ nbUtilisations: 0, supprimeLe: "2026-10-01T09:00:00.000Z" })
    ).toContain("archivé");
  });

  it("autorise l'archivage d'un média inutilisé", () => {
    expect(raisonRefusArchivage({ nbUtilisations: 0, supprimeLe: null })).toBeNull();
  });
});

describe("ordre d'affichage de la grille", () => {
  it("range l'import le plus récent en tête, le nom en départage", () => {
    const ancien = media({ id: "a", nomFichier: "ancien.webp", creeLe: "2026-09-01T08:00:00.000Z" });
    const premier = media({ id: "b", nomFichier: "bravo.webp", creeLe: "2026-10-12T08:00:00.000Z" });
    const second = media({ id: "c", nomFichier: "alpha.webp", creeLe: "2026-10-12T08:00:00.000Z" });

    expect(trierMedias([ancien, premier, second]).map((actif) => actif.nomFichier)).toEqual([
      "alpha.webp",
      "bravo.webp",
      "ancien.webp",
    ]);
  });

  it("ne touche pas à la liste qu'on lui donne", () => {
    const source = [media(), media({ id: "b" })];
    const triee = trierMedias(source);
    triee.pop();

    expect(source).toHaveLength(2);
  });
});

describe("filtrage de la grille", () => {
  const bibliotheque: MediaAsset[] = [
    media({
      id: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f601",
      nomFichier: "console-iroko.webp",
      titre: "Console iroko",
      altText: "Console en iroko massif.",
      dossier: "atelier",
      creeLe: "2026-10-04T09:00:00.000Z",
    }),
    media({
      id: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f602",
      nomFichier: "macro-bubinga.webp",
      titre: "Macro bubinga",
      altText: "Détail d'une veinure de bubinga.",
      dossier: "essences",
      creeLe: "2026-10-03T09:00:00.000Z",
    }),
    media({
      id: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f603",
      nomFichier: "plan-structure-r2.pdf",
      mimeType: "application/pdf",
      publicUrl: null,
      largeur: null,
      hauteur: null,
      altText: null,
      titre: "Plan structure R2",
      dossier: "plans",
      creeLe: "2026-10-02T09:00:00.000Z",
    }),
    media({
      id: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f604",
      nomFichier: "ancien-plan-masse.pdf",
      mimeType: "application/pdf",
      publicUrl: null,
      largeur: null,
      hauteur: null,
      altText: null,
      titre: "Ancien plan de masse",
      dossier: "plans",
      statut: "ARCHIVED",
      supprimeLe: "2026-09-20T09:00:00.000Z",
      creeLe: "2026-09-01T09:00:00.000Z",
    }),
  ];

  it("masque les archivés tant qu'on ne les demande pas", () => {
    const visibles = filtrerMedias(bibliotheque, filtres());
    expect(visibles.map((actif) => actif.nomFichier)).toEqual([
      "console-iroko.webp",
      "macro-bubinga.webp",
      "plan-structure-r2.pdf",
    ]);
  });

  it("montre les archivés quand l'opérateur le demande", () => {
    const visibles = filtrerMedias(bibliotheque, filtres({ archives: true }));
    expect(visibles).toHaveLength(4);
  });

  it("cherche dans le nom, le titre et le texte alternatif, sans accent ni casse", () => {
    expect(
      filtrerMedias(bibliotheque, filtres({ recherche: "CONSOLE" })).map((m) => m.nomFichier)
    ).toEqual(["console-iroko.webp"]);
    expect(
      filtrerMedias(bibliotheque, filtres({ recherche: "veinure" })).map((m) => m.nomFichier)
    ).toEqual(["macro-bubinga.webp"]);
    expect(
      filtrerMedias(bibliotheque, filtres({ recherche: "BUBINGA" })).map((m) => m.nomFichier)
    ).toEqual(["macro-bubinga.webp"]);
  });

  it("sépare les images des documents", () => {
    expect(filtrerMedias(bibliotheque, filtres({ nature: "document" }))).toHaveLength(1);
    expect(filtrerMedias(bibliotheque, filtres({ nature: "image" }))).toHaveLength(2);
  });

  it("filtre par dossier, exactement", () => {
    expect(
      filtrerMedias(bibliotheque, filtres({ dossier: "plans" })).map((m) => m.nomFichier)
    ).toEqual(["plan-structure-r2.pdf"]);
  });

  it("cumule les critères au lieu de les oublier", () => {
    const visibles = filtrerMedias(
      bibliotheque,
      filtres({ nature: "image", dossier: "essences", recherche: "bubinga" })
    );
    expect(visibles.map((m) => m.nomFichier)).toEqual(["macro-bubinga.webp"]);
  });

  it("liste les dossiers présents, sans doublon ni valeur vide", () => {
    expect(dossiersPresents([...bibliotheque, media({ dossier: null })])).toEqual([
      "atelier",
      "essences",
      "plans",
    ]);
  });

  it("totalise le poids des actifs visibles et leur nature", () => {
    expect(poidsTotal([media({ tailleOctets: 1000 }), media({ tailleOctets: 24 })])).toBe(1024);
    expect(compterParNature(bibliotheque)).toEqual({ images: 2, documents: 2 });
  });
});

import { describe, expect, it } from "vitest";

import { LONGUEUR_TITRE_MAX } from "@/domaine/media";

import { valeursDepuis, verifier, valeursVierges } from "../valeurs-formulaire-media";

import type { MediaAsset } from "@/schemas/media";

/**
 * Valeurs du dialogue d'édition, telles que l'opérateur les frappe.
 *
 * Tout est chaîne : un champ numérique vide n'est pas zéro, c'est « pas encore
 * saisi ». La conversion vers la saisie du dépôt vit ici, en pur, et les
 * erreurs viennent du domaine — le formulaire ne réécrit aucune règle.
 */
function media(overrides: Partial<MediaAsset> = {}): MediaAsset {
  return {
    id: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f601",
    storageKey: "medias/atelier/console-iroko.webp",
    publicUrl: "/demo-medias/console-iroko.webp",
    nomFichier: "console-iroko.webp",
    mimeType: "image/webp",
    tailleOctets: 26_582,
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

describe("valeursDepuis", () => {
  it("pré-remplit le dialogue depuis le média, point focal en pourcentage", () => {
    expect(valeursDepuis(media({ pointFocalX: 0.4, pointFocalY: 0.6 }))).toEqual({
      titre: "Console iroko",
      altText: "Console en iroko massif dans l'atelier.",
      legende: "",
      dossier: "atelier",
      pointFocalX: "40",
      pointFocalY: "60",
    });
  });

  it("traduit une métadonnée absente par un champ vide, jamais par un mot", () => {
    const valeurs = valeursDepuis(
      media({ titre: null, legende: null, dossier: null, pointFocalX: null, pointFocalY: null })
    );

    expect(valeurs.titre).toBe("");
    expect(valeurs.legende).toBe("");
    expect(valeurs.dossier).toBe("");
    expect(valeurs.pointFocalX).toBe("");
    expect(valeurs.pointFocalY).toBe("");
  });

  it("garde le point focal à deux décimales près de ce qui est saisi", () => {
    const valeurs = valeursDepuis(media({ pointFocalX: 0.125, pointFocalY: 1 }));
    expect(valeurs.pointFocalX).toBe("13");
    expect(valeurs.pointFocalY).toBe("100");
  });

  it("propose un formulaire vierge, alternative comprise", () => {
    expect(valeursVierges()).toEqual({
      titre: "",
      altText: "",
      legende: "",
      dossier: "",
      pointFocalX: "",
      pointFocalY: "",
    });
  });
});

describe("verifier", () => {
  it("accepte une saisie complète et rend la saisie du dépôt", () => {
    const valeurs = valeursDepuis(media({ titre: " Console iroko ", legende: " Atelier " }));

    expect(verifier(valeurs, media())).toEqual({
      saisie: {
        titre: "Console iroko",
        altText: "Console en iroko massif dans l'atelier.",
        legende: "Atelier",
        dossier: "atelier",
        pointFocalX: null,
        pointFocalY: null,
      },
      erreurs: {},
    });
  });

  it("conserve les mêmes refus que le domaine, sans les réécrire", () => {
    const valeurs = { ...valeursDepuis(media()), altText: "  ", dossier: "Atelier" };
    const { saisie, erreurs } = verifier(valeurs, media());

    expect(saisie).toBeNull();
    expect(erreurs.altText).toMatch(/alternatif/);
    expect(erreurs.dossier).toMatch(/minuscules/);
  });

  it("traduit deux champs de point focal vides par « aucun point focal »", () => {
    const valeurs = { ...valeursDepuis(media()), pointFocalX: "", pointFocalY: "" };
    expect(verifier(valeurs, media()).saisie?.pointFocalX).toBeNull();
    expect(verifier(valeurs, media()).saisie?.pointFocalY).toBeNull();
  });

  it("convertit un pourcentage en ratio borné", () => {
    const valeurs = { ...valeursDepuis(media()), pointFocalX: "35", pointFocalY: "12,5" };

    expect(verifier(valeurs, media()).saisie).toMatchObject({
      pointFocalX: 0.35,
      pointFocalY: 0.13,
    });
  });

  it("refuse un point focal posé sur un seul axe", () => {
    const valeurs = { ...valeursDepuis(media()), pointFocalX: "35", pointFocalY: "" };
    const { saisie, erreurs } = verifier(valeurs, media());

    expect(saisie).toBeNull();
    expect(erreurs.pointFocal).toMatch(/deux axes/);
  });

  it("refuse un pourcentage illisible ou hors bornes, en nommant la limite", () => {
    const horsBornes = { ...valeursDepuis(media()), pointFocalX: "140", pointFocalY: "50" };
    const illisible = { ...valeursDepuis(media()), pointFocalX: "au milieu", pointFocalY: "50" };

    expect(verifier(horsBornes, media()).erreurs.pointFocal).toMatch(/entre 0 et 100/);
    expect(verifier(illisible, media()).erreurs.pointFocal).toMatch(/pourcentage/);
    expect(verifier(horsBornes, media()).saisie).toBeNull();
    expect(verifier(illisible, media()).saisie).toBeNull();
  });

  it("n'exige pas d'alternative pour un document", () => {
    const document = media({ mimeType: "application/pdf", largeur: null, hauteur: null });
    const valeurs = { ...valeursDepuis(document), altText: "" };

    expect(verifier(valeurs, document).saisie).not.toBeNull();
  });

  it("rend toutes les fautes d'un coup : l'opérateur ne corrige pas au fil des essais", () => {
    const valeurs = {
      ...valeursDepuis(media()),
      titre: "x".repeat(LONGUEUR_TITRE_MAX + 1),
      altText: "",
      dossier: "Atelier",
      pointFocalX: "200",
      pointFocalY: "",
    };

    expect(Object.keys(verifier(valeurs, media()).erreurs).sort()).toEqual([
      "altText",
      "dossier",
      "pointFocal",
      "titre",
    ]);
  });

  it("accepte un titre effacé : vider une métadonnée est un droit", () => {
    const valeurs = { ...valeursDepuis(media()), titre: "   ", legende: "" };
    const { saisie, erreurs } = verifier(valeurs, media());

    expect(erreurs).toEqual({});
    expect(saisie).toMatchObject({ titre: null, legende: null });
  });
});
import { describe, expect, it } from "vitest";

import {
  erreursFormulaireProduit,
  referenceProposee,
  versSaisieCreationProduit,
  versSaisieProduit,
  valeursDepuisProduit,
  valeursProduitVierges,
} from "../valeurs-formulaire-produit";

import type { ProduitEbenisterie } from "@/schemas/ebenisterie";

const PRODUIT: ProduitEbenisterie = {
  id: "00000000-0000-0000-0000-000000000001",
  reference: "EB-TABLE-PAD-12",
  nom: "Table de réunion en padouk",
  essenceBois: "padouk",
  prixFcfa: 850000,
  longueurCm: 360,
  largeurCm: 120,
  hauteurCm: 75,
  description: "Table monobloc de douze places.",
  options: ["Finition mate", "Passage de câbles intégré"],
  couvertureMediaId: "11111111-1111-1111-1111-111111111111",
  galerie: ["22222222-2222-2222-2222-222222222222"],
  nbVentes: 3,
  statut: "PUBLIE",
  publieLe: "2026-10-15T10:00:00.000Z",
  creeLe: "2026-10-10T08:00:00.000Z",
  misAJourLe: "2026-10-20T09:00:00.000Z",
  supprimeLe: null,
};

describe("valeursDepuisProduit", () => {
  it("convertit un DTO en valeurs de formulaire", () => {
    const valeurs = valeursDepuisProduit(PRODUIT);
    expect(valeurs.reference).toBe("EB-TABLE-PAD-12");
    expect(valeurs.nom).toBe("Table de réunion en padouk");
    expect(valeurs.essenceBois).toBe("padouk");
    expect(valeurs.prixFcfa).toBe("850000");
    expect(valeurs.longueurCm).toBe("360");
    expect(valeurs.largeurCm).toBe("120");
    expect(valeurs.hauteurCm).toBe("75");
    expect(valeurs.description).toBe("Table monobloc de douze places.");
    expect(valeurs.options).toBe("Finition mate\nPassage de câbles intégré");
    expect(valeurs.couvertureMediaId).toBe("11111111-1111-1111-1111-111111111111");
    expect(valeurs.galerie).toEqual(["22222222-2222-2222-2222-222222222222"]);
  });

  it("convertit les dimensions nulles en chaîne vide", () => {
    const sansDimensions = { ...PRODUIT, longueurCm: null, largeurCm: null, hauteurCm: null };
    const valeurs = valeursDepuisProduit(sansDimensions);
    expect(valeurs.longueurCm).toBe("");
    expect(valeurs.largeurCm).toBe("");
    expect(valeurs.hauteurCm).toBe("");
  });

  it("convertit une couverture nulle en chaîne vide", () => {
    const sansCouverture = { ...PRODUIT, couvertureMediaId: null };
    const valeurs = valeursDepuisProduit(sansCouverture);
    expect(valeurs.couvertureMediaId).toBe("");
  });
});

describe("valeursProduitVierges", () => {
  it("donne des valeurs vides avec un tableau de galerie neuf", () => {
    const une = valeursProduitVierges();
    const deux = valeursProduitVierges();
    expect(une.galerie).not.toBe(deux.galerie);
    expect(une.reference).toBe("");
    expect(une.nom).toBe("");
  });
});

describe("versSaisieProduit", () => {
  it("convertit les valeurs en saisie d'édition", () => {
    const valeurs = valeursDepuisProduit(PRODUIT);
    const saisie = versSaisieProduit(valeurs);
    expect(saisie.nom).toBe(PRODUIT.nom);
    expect(saisie.essenceBois).toBe(PRODUIT.essenceBois);
    expect(saisie.prixFcfa).toBe(PRODUIT.prixFcfa);
    expect(saisie.longueurCm).toBe(PRODUIT.longueurCm);
    expect(saisie.description).toBe(PRODUIT.description);
    expect(saisie.options).toEqual(PRODUIT.options);
    expect(saisie.couvertureMediaId).toBe(PRODUIT.couvertureMediaId);
    expect(saisie.galerie).toEqual(PRODUIT.galerie);
  });

  it("transforme une description vide en null", () => {
    const valeurs = { ...valeursDepuisProduit(PRODUIT), description: "   " };
    const saisie = versSaisieProduit(valeurs);
    expect(saisie.description).toBeNull();
  });

  it("transforme une couverture vide en null", () => {
    const valeurs = { ...valeursDepuisProduit(PRODUIT), couvertureMediaId: "" };
    const saisie = versSaisieProduit(valeurs);
    expect(saisie.couvertureMediaId).toBeNull();
  });

  it("refuse un prix illisible en NaN", () => {
    const valeurs = { ...valeursDepuisProduit(PRODUIT), prixFcfa: "abc" };
    const saisie = versSaisieProduit(valeurs);
    expect(Number.isNaN(saisie.prixFcfa)).toBe(true);
  });

  it("refuse une dimension facultative illisible en NaN", () => {
    const valeurs = { ...valeursDepuisProduit(PRODUIT), longueurCm: "abc" };
    const saisie = versSaisieProduit(valeurs);
    expect(Number.isNaN(saisie.longueurCm)).toBe(true);
  });
});

describe("versSaisieCreationProduit", () => {
  it("ajoute la référence à la saisie", () => {
    const valeurs = valeursDepuisProduit(PRODUIT);
    const saisie = versSaisieCreationProduit(valeurs);
    expect(saisie.reference).toBe(PRODUIT.reference);
    expect(saisie.nom).toBe(PRODUIT.nom);
  });
});

describe("erreursFormulaireProduit", () => {
  it("ne retourne aucune erreur pour des valeurs valides", () => {
    const valeurs = valeursDepuisProduit(PRODUIT);
    expect(erreursFormulaireProduit(valeurs, "edition")).toEqual({});
  });

  it("signale le nom requis", () => {
    const valeurs = { ...valeursDepuisProduit(PRODUIT), nom: "" };
    const erreurs = erreursFormulaireProduit(valeurs, "edition");
    expect(erreurs.nom).toBeDefined();
  });

  it("signale une essence invalide", () => {
    const valeurs = { ...valeursDepuisProduit(PRODUIT), essenceBois: "acier" };
    const erreurs = erreursFormulaireProduit(valeurs, "edition");
    expect(erreurs.essenceBois).toBeDefined();
  });

  it("signale une référence invalide à la création", () => {
    const valeurs = { ...valeursDepuisProduit(PRODUIT), reference: "ref invalide" };
    const erreurs = erreursFormulaireProduit(valeurs, "creation");
    expect(erreurs.reference).toBeDefined();
  });

  it("ne juge pas la référence en édition", () => {
    const valeurs = { ...valeursDepuisProduit(PRODUIT), reference: "ref invalide" };
    const erreurs = erreursFormulaireProduit(valeurs, "edition");
    expect(erreurs.reference).toBeUndefined();
  });
});

describe("referenceProposee", () => {
  it("propose une référence depuis le nom", () => {
    expect(referenceProposee("Table de réunion en padouk")).toBe("TABLE-DE-REUNION-EN-PADOUK");
  });
});
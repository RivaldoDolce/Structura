import { describe, expect, it } from "vitest";

import {
  CARACTERISTIQUES_MAX,
  CHAMPS_SAISIE_PRODUIT,
  ESSENCES_BOIS,
  GALERIE_MAX,
  LIBELLES_ESSENCES,
  LONGUEUR_NOM_PRODUIT_MAX,
  LONGUEUR_REFERENCE_PRODUIT_MAX,
  PRIX_FCFA_MAX,
  erreursSaisieProduit,
  filtrerProduits,
  raisonRefusPublicationProduit,
  raisonRefusReferenceProduit,
  referenceDepuisNom,
  trierProduits,
} from "../ebenisterie";

import type { ProduitEbenisterie, SaisieProduit } from "@/schemas/ebenisterie";

/**
 * Règles métier de l'ébénisterie (cahier §21).
 *
 * Un produit vendu se reconnaît à sa référence, son essence et son prix :
 * sans couverture, il ne peut pas tenir la promesse visuelle du catalogue.
 */

function saisieValide(overrides: Partial<SaisieProduit> = {}): SaisieProduit {
  return {
    nom: "Table de réunion en padouk",
    essenceBois: "padouk",
    prixFcfa: 850_000,
    longueurCm: 360,
    largeurCm: 120,
    hauteurCm: 75,
    description: "Table monobloc douze places, finition mate, piétement fuselé.",
    options: ["Finition mate", "Passage de câbles"],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01",
    galerie: [],
    ...overrides,
  };
}

function produitValide(overrides: Partial<ProduitEbenisterie> = {}): ProduitEbenisterie {
  return {
    id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0a01",
    reference: "EB-TABLE-PAD-12",
    ...saisieValide(),
    nbVentes: 0,
    statut: "BROUILLON",
    publieLe: null,
    creeLe: "2026-10-12T08:00:00.000Z",
    misAJourLe: "2026-10-20T09:00:00.000Z",
    supprimeLe: null,
    ...overrides,
  };
}

describe("Identité technique du produit", () => {
  it("dérive la référence du nom : majuscules, sans accents", () => {
    expect(referenceDepuisNom("Table de réunion padouk")).toBe("TABLE-DE-REUNION-PADOUK");
    expect(referenceDepuisNom("Console Ébène & Rotin")).toBe("CONSOLE-EBENE-ROTIN");
  });

  it("borne la référence dérivée sans laisser de tiret final", () => {
    const derivee = referenceDepuisNom("Guéridon d'exception aux finitions les plus rares");
    expect(derivee.length).toBeLessThanOrEqual(LONGUEUR_REFERENCE_PRODUIT_MAX);
    expect(derivee.endsWith("-")).toBe(false);
  });

  it("refuse une référence mal formée et explique pourquoi", () => {
    expect(raisonRefusReferenceProduit("eb-table")).toMatch(/référence/i);
    expect(raisonRefusReferenceProduit("EB_TABLE")).toMatch(/référence/i);
    expect(raisonRefusReferenceProduit("EB-TABLE")).toBeNull();
  });
});

describe("Essences de bois", () => {
  it("reste la liste fermée du site, avec un libellé chacune", () => {
    expect(ESSENCES_BOIS).toEqual(["padouk", "iroko", "bubinga", "ebene", "ayous"]);
    for (const essence of ESSENCES_BOIS) {
      expect(LIBELLES_ESSENCES[essence].length).toBeGreaterThan(0);
    }
  });
});

describe("Erreurs de saisie, champ par champ", () => {
  it("exige un nom de taille raisonnable", () => {
    expect(erreursSaisieProduit(saisieValide({ nom: "  " })).nom).toMatch(/nom/i);
    expect(
      erreursSaisieProduit(saisieValide({ nom: "A".repeat(LONGUEUR_NOM_PRODUIT_MAX + 1) })).nom
    ).toMatch(/nom/i);
  });

  it("refuse une essence hors de la liste fermée", () => {
    expect(
      erreursSaisieProduit(saisieValide({ essenceBois: "acajou" as never })).essenceBois
    ).toBeDefined();
  });

  it("refuse un prix négatif, fractionnaire ou hors du plafond", () => {
    expect(erreursSaisieProduit(saisieValide({ prixFcfa: -1 })).prixFcfa).toMatch(/prix/i);
    expect(erreursSaisieProduit(saisieValide({ prixFcfa: 100.5 })).prixFcfa).toMatch(/prix/i);
    expect(erreursSaisieProduit(saisieValide({ prixFcfa: PRIX_FCFA_MAX + 1 })).prixFcfa).toMatch(
      /prix/i
    );
  });

  it("refuse des dimensions négatives, fractionnaires ou incohérentes", () => {
    expect(erreursSaisieProduit(saisieValide({ longueurCm: -1 })).longueurCm).toBeDefined();
    expect(erreursSaisieProduit(saisieValide({ largeurCm: 0.5 })).largeurCm).toBeDefined();
    expect(erreursSaisieProduit(saisieValide({ hauteurCm: 500 })).hauteurCm).toBeDefined();
  });

  it("borne les options et refuse les doublons à casse près", () => {
    expect(
      erreursSaisieProduit(
        saisieValide({ options: Array.from({ length: CARACTERISTIQUES_MAX + 1 }, (_, i) => `Option ${i}`) })
      ).options
    ).toMatch(/options/i);

    expect(
      erreursSaisieProduit(saisieValide({ options: ["Finition mate", "finition mate"] })).options
    ).toMatch(/deux fois/i);
  });

  it("vérifie la couverture et la galerie", () => {
    expect(
      erreursSaisieProduit(saisieValide({ couvertureMediaId: "faux" })).couvertureMediaId
    ).toBeDefined();

    expect(
      erreursSaisieProduit(
        saisieValide({
          couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01",
          galerie: ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01"],
        })
      ).galerie
    ).toMatch(/couverture/i);

    expect(
      erreursSaisieProduit(
        saisieValide({
          galerie: [
            "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02",
            "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02",
          ],
        })
      ).galerie
    ).toMatch(/deux fois/i);
  });

  it("ne dit rien quand la saisie est complète", () => {
    expect(erreursSaisieProduit(saisieValide())).toEqual({});
  });

  it("rend une seule raison, dans l'ordre du formulaire", () => {
    expect(CHAMPS_SAISIE_PRODUIT[0]).toBe("nom");
    expect(raisonRefusPublicationProduit({ ...produitValide(), nom: " " })).toMatch(/nom/i);
  });
});

describe("Publication d'un produit", () => {
  it("refuse un produit archivé, sans nom, sans essence, sans prix ou sans couverture", () => {
    expect(
      raisonRefusPublicationProduit({ ...produitValide(), statut: "ARCHIVE" })
    ).toMatch(/archivé/i);
    expect(raisonRefusPublicationProduit({ ...produitValide(), essenceBois: "acajou" as never })).toMatch(
      /essence/i
    );
    expect(raisonRefusPublicationProduit({ ...produitValide(), prixFcfa: -1 })).toMatch(/prix/i);
    expect(raisonRefusPublicationProduit({ ...produitValide(), couvertureMediaId: null })).toMatch(
      /couverture/i
    );
  });

  it("n'explique rien sur un produit publiable", () => {
    expect(raisonRefusPublicationProduit(produitValide())).toBeNull();
  });
});

describe("Filtres et tri de la file de travail", () => {
  const produits = [
    produitValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0a01",
      reference: "EB-TABLE-PAD-12",
      nom: "Table de réunion en padouk",
      essenceBois: "padouk",
      statut: "PUBLIE",
      publieLe: "2026-10-15T10:00:00.000Z",
      misAJourLe: "2026-10-20T09:00:00.000Z",
    }),
    produitValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0a02",
      reference: "EB-BIBLIO-EBENE",
      nom: "Bibliothèque basse en ébène",
      essenceBois: "ebene",
      statut: "BROUILLON",
      misAJourLe: "2026-10-22T09:00:00.000Z",
    }),
    produitValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0a03",
      reference: "EB-CONSOLE-IRO",
      nom: "Console d'accueil en iroko",
      essenceBois: "iroko",
      statut: "ARCHIVE",
      misAJourLe: "2026-10-18T09:00:00.000Z",
      supprimeLe: "2026-10-18T09:00:00.000Z",
    }),
  ];

  it("recherche sans accents dans la référence, le nom et la description", () => {
    expect(filtrerProduits(produits, { recherche: "ebene", essence: null, statut: null })).toHaveLength(1);
    expect(filtrerProduits(produits, { recherche: "ÉBÈNE", essence: null, statut: null })).toHaveLength(1);
    expect(filtrerProduits(produits, { recherche: "inconnu", essence: null, statut: null })).toHaveLength(0);
  });

  it("filtre par essence et par statut", () => {
    expect(filtrerProduits(produits, { recherche: "", essence: "padouk", statut: null })).toHaveLength(1);
    expect(filtrerProduits(produits, { recherche: "", essence: null, statut: "ARCHIVE" })).toHaveLength(1);
  });

  it("trie par dernière modification, puis nom", () => {
    const tries = trierProduits(produits);
    expect(tries.map((produit) => produit.reference)).toEqual([
      "EB-BIBLIO-EBENE",
      "EB-TABLE-PAD-12",
      "EB-CONSOLE-IRO",
    ]);
  });
});

describe("Limite de la galerie", () => {
  it("reste bornée et testable", () => {
    expect(GALERIE_MAX).toBeGreaterThan(0);
  });
});

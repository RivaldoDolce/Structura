import { describe, expect, it } from "vitest";

import {
  CHAMPS_SAISIE_BIEN,
  DOCUMENTS_JURIDIQUES_MAX,
  GALERIE_MAX,
  LIBELLES_TYPES_TRANSACTION,
  LONGUEUR_REFERENCE_BIEN_MAX,
  LONGUEUR_REFERENCE_BIEN_MIN,
  LONGUEUR_TITRE_BIEN_MAX,
  PRIX_FCFA_MAX,
  SURFACE_M2_MAX,
  TYPES_TRANSACTION,
  erreursSaisieBien,
  filtrerBiens,
  raisonRefusPublicationBien,
  raisonRefusReferenceBien,
  referenceDepuisTitre,
  trierBiens,
} from "../immobilier";

import type { BienImmobilier, SaisieBien } from "@/schemas/immobilier";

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
    description: "Bel appartement traversant, trois chambres, balcon filant.",
    documentsJuridiques: [],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01",
    galerie: [],
    ...overrides,
  };
}

function bienValide(overrides: Partial<BienImmobilier> = {}): BienImmobilier {
  return {
    id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0b01",
    reference: "IM-APT-DKR-03",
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

describe("Identité technique du bien", () => {
  it("dérive la référence du titre : majuscules, sans accents", () => {
    expect(referenceDepuisTitre("Appartement T3 centre-ville")).toBe("APPARTEMENT-T3-CENTRE-VILLE");
    expect(referenceDepuisTitre("Villa avec piscine & vue mer")).toBe("VILLA-AVEC-PISCINE-VUE-MER");
  });

  it("borne la référence dérivée sans laisser de tiret final", () => {
    const derivee = referenceDepuisTitre(
      "Propriété d'exception aux finitions les plus rares de la région"
    );
    expect(derivee.length).toBeLessThanOrEqual(LONGUEUR_REFERENCE_BIEN_MAX);
    expect(derivee.endsWith("-")).toBe(false);
  });

  it("refuse une référence mal formée et explique pourquoi", () => {
    expect(raisonRefusReferenceBien("im-apt")).toMatch(/référence/i);
    expect(raisonRefusReferenceBien("IM_APT")).toMatch(/référence/i);
    expect(raisonRefusReferenceBien("I".repeat(LONGUEUR_REFERENCE_BIEN_MIN - 1))).toMatch(
      /référence/i
    );
    expect(raisonRefusReferenceBien("IM-APT")).toBeNull();
  });
});

describe("Types de transaction", () => {
  it("reste la liste fermée du site, avec un libellé chacune", () => {
    expect(TYPES_TRANSACTION).toEqual(["VENTE", "LOCATION"]);
    for (const type of TYPES_TRANSACTION) {
      expect(LIBELLES_TYPES_TRANSACTION[type].length).toBeGreaterThan(0);
    }
  });
});

describe("Erreurs de saisie, champ par champ", () => {
  it("exige un titre de taille raisonnable", () => {
    expect(erreursSaisieBien(saisieValide({ titre: "  " })).titre).toMatch(/titre/i);
    expect(
      erreursSaisieBien(saisieValide({ titre: "A".repeat(LONGUEUR_TITRE_BIEN_MAX + 1) })).titre
    ).toMatch(/titre/i);
  });

  it("refuse un type de transaction hors de la liste fermée", () => {
    expect(
      erreursSaisieBien(saisieValide({ typeTransaction: "ECHANGE" as never })).typeTransaction
    ).toBeDefined();
  });

  it("refuse un prix négatif ou hors du plafond", () => {
    expect(
      erreursSaisieBien(saisieValide({ prixFcfa: -1 })).prixFcfa
    ).toMatch(/prix/i);
    expect(
      erreursSaisieBien(saisieValide({ prixFcfa: PRIX_FCFA_MAX + 1 })).prixFcfa
    ).toMatch(/prix/i);
  });

  it("borne la surface", () => {
    expect(
      erreursSaisieBien(saisieValide({ surfaceM2: SURFACE_M2_MAX + 1 })).surfaceM2
    ).toMatch(/surface/i);
  });

  it("borne le nombre de pièces et de chambres", () => {
    expect(
      erreursSaisieBien(saisieValide({ nbPieces: 0 })).nbPieces
    ).toMatch(/pièces/i);
    expect(
      erreursSaisieBien(saisieValide({ nbChambres: 1_001 })).nbChambres
    ).toMatch(/chambres/i);
  });

  it("refuse les doublons de documents juridiques", () => {
    const doublons = ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02"];
    expect(
      erreursSaisieBien(saisieValide({ documentsJuridiques: [...doublons, ...doublons] }))
        .documentsJuridiques
    ).toMatch(/deux fois/i);
  });

  it("ne dit rien quand la saisie est complète", () => {
    expect(erreursSaisieBien(saisieValide())).toEqual({});
  });

  it("rend une seule raison, dans l'ordre du formulaire", () => {
    expect(CHAMPS_SAISIE_BIEN[0]).toBe("titre");
    expect(raisonRefusPublicationBien({ ...bienValide(), titre: " " })).toMatch(/titre/i);
  });
});

describe("Publication d'un bien", () => {
  it("refuse un bien archivé, sans titre, sans type, sans prix ou sans couverture", () => {
    expect(
      raisonRefusPublicationBien({ ...bienValide(), statut: "ARCHIVE" })
    ).toMatch(/archivé/i);
    expect(
      raisonRefusPublicationBien({
        ...bienValide(),
        typeTransaction: "INCONNU" as never,
      })
    ).toMatch(/type/i);
    expect(
      raisonRefusPublicationBien({ ...bienValide(), prixFcfa: -1 })
    ).toMatch(/prix/i);
    expect(
      raisonRefusPublicationBien({ ...bienValide(), couvertureMediaId: null })
    ).toMatch(/couverture/i);
  });

  it("n'explique rien sur un bien publiable", () => {
    expect(raisonRefusPublicationBien(bienValide())).toBeNull();
  });
});

describe("Filtres et tri de la file de travail", () => {
  const biens = [
    bienValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0b01",
      reference: "IM-APT-DKR-03",
      titre: "Appartement T3 centre-ville",
      typeTransaction: "VENTE",
      localisation: "Dakar, Plateau",
      statut: "PUBLIE",
      publieLe: "2026-10-15T10:00:00.000Z",
      misAJourLe: "2026-10-20T09:00:00.000Z",
    }),
    bienValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0b02",
      reference: "IM-VILLA-SAL-07",
      titre: "Villa avec piscine, Saly",
      typeTransaction: "LOCATION",
      localisation: "Saly, Petite Côte",
      statut: "BROUILLON",
      misAJourLe: "2026-10-22T09:00:00.000Z",
    }),
    bienValide({
      id: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0b03",
      reference: "IM-BUREAU-DKR-11",
      titre: "Bureaux stands, Plateau",
      typeTransaction: "VENTE",
      localisation: "Dakar, Plateau",
      statut: "ARCHIVE",
      misAJourLe: "2026-10-18T09:00:00.000Z",
      supprimeLe: "2026-10-18T09:00:00.000Z",
    }),
  ];

  it("recherche sans accents dans la référence, le titre et la description", () => {
    expect(filtrerBiens(biens, { recherche: "plateau", type: null, statut: null })).toHaveLength(2);
    expect(filtrerBiens(biens, { recherche: "PLATEAU", type: null, statut: null })).toHaveLength(2);
    expect(filtrerBiens(biens, { recherche: "inconnu", type: null, statut: null })).toHaveLength(0);
  });

  it("filtre par type de transaction et par statut", () => {
    expect(filtrerBiens(biens, { recherche: "", type: "LOCATION", statut: null })).toHaveLength(1);
    expect(filtrerBiens(biens, { recherche: "", type: null, statut: "ARCHIVE" })).toHaveLength(1);
  });

  it("trie par dernière modification, puis titre", () => {
    const tries = trierBiens(biens);
    expect(tries.map((bien) => bien.reference)).toEqual([
      "IM-VILLA-SAL-07",
      "IM-APT-DKR-03",
      "IM-BUREAU-DKR-11",
    ]);
  });
});

describe("Composition média d'un bien", () => {
  it("borne les documents juridiques et la galerie", () => {
    const documents = Array.from(
      { length: DOCUMENTS_JURIDIQUES_MAX + 1 },
      (_, index) => `c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c${String(index).padStart(2, "0")}`
    );
    expect(
      erreursSaisieBien(saisieValide({ documentsJuridiques: documents }))
        .documentsJuridiques
    ).toMatch(/dépasser/i);

    const galerie = Array.from(
      { length: GALERIE_MAX + 1 },
      (_, index) => `c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c${String(index).padStart(2, "0")}`
    );
    expect(erreursSaisieBien(saisieValide({ galerie })).galerie).toMatch(/dépasser/i);
  });

  it("refuse une couverture répétée dans la galerie", () => {
    const couverture = "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01";
    expect(
      erreursSaisieBien(
        saisieValide({ couvertureMediaId: couverture, galerie: [couverture] })
      ).galerie
    ).toMatch(/couverture/i);
  });

  it("refuse une image de galerie qui n'est pas un identifiant", () => {
    expect(
      erreursSaisieBien(saisieValide({ galerie: ["pas-un-identifiant"] })).galerie
    ).toMatch(/invalide/i);
  });
});

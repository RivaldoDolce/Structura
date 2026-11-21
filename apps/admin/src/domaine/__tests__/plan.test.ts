import { describe, expect, it } from "vitest";

import {
  CARACTERISTIQUES_MAX,
  CHAMPS_SAISIE_PLAN,
  GALERIE_MAX,
  LIBELLES_TYPES_BATIMENT,
  LONGUEUR_CARACTERISTIQUE_MAX,
  LONGUEUR_DESCRIPTION_PLAN_MAX,
  LONGUEUR_REFERENCE_PLAN_MAX,
  LONGUEUR_TITRE_PLAN_MAX,
  PRIX_FCFA_MAX,
  TYPES_BATIMENT,
  erreursSaisiePlan,
  filtrerPlans,
  raisonRefusPublicationPlan,
  raisonRefusReference,
  raisonRefusSaisiePlan,
  referenceDepuisTitre,
  referenceValide,
  trierPlans,
} from "../plan";

import type { Plan, SaisiePlan } from "@/schemas/plan";

/**
 * Règles métier des plans du catalogue (cahier §20).
 *
 * La référence est l'identité technique du plan : elle est proposée, jamais
 * imposée, et figée après création — comme le code d'une section. Le prix, la
 * couverture et le type décident de la publication : un catalogue vendu doit
 * montrer un produit mesurable.
 */

function saisieValide(overrides: Partial<SaisiePlan> = {}): SaisiePlan {
  return {
    titre: "Villa R+1 patio padouk",
    typeBatiment: "villa",
    prixFcfa: 4_500_000,
    superficieM2: 340,
    nbNiveaux: 2,
    nbChambres: 5,
    nbSallesDeBain: 4,
    description: "Villa contemporaine R+1, structure béton armé et menuiseries en padouk.",
    caracteristiques: ["Patio ventilé", "Menuiseries padouk"],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07",
    fichierMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d",
    galerie: [],
    ...overrides,
  };
}

function planValide(overrides: Partial<Plan> = {}): Plan {
  return {
    id: "1f0a2b3c-4d5e-4f6a-8b9c-0d1e2f3a4b01",
    reference: "ST-VILLA-R1-PAD",
    titre: "Villa R+1 patio padouk",
    typeBatiment: "villa",
    prixFcfa: 4_500_000,
    superficieM2: 340,
    nbNiveaux: 2,
    nbChambres: 5,
    nbSallesDeBain: 4,
    description: "Villa contemporaine R+1, structure béton armé et menuiseries en padouk.",
    caracteristiques: ["Patio ventilé", "Menuiseries padouk"],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07",
    fichierMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d",
    galerie: [],
    nbVentes: 0,
    statut: "BROUILLON",
    publieLe: null,
    creeLe: "2026-10-10T08:00:00.000Z",
    misAJourLe: "2026-10-20T09:00:00.000Z",
    supprimeLe: null,
    ...overrides,
  };
}

describe("Identité technique du plan", () => {
  it("dérive la référence du titre : majuscules, sans accents", () => {
    expect(referenceDepuisTitre("Villa R+1 patio padouk")).toBe("VILLA-R-1-PATIO-PADOUK");
    expect(referenceDepuisTitre("Duplex Ébène & Rotin")).toBe("DUPLEX-EBENE-ROTIN");
    expect(referenceDepuisTitre("Immeuble R+4 — vingt logements")).toBe(
      "IMMEUBLE-R-4-VINGT-LOGEMENTS"
    );
  });

  it("borne la référence dérivée sans laisser de tiret final", () => {
    const derivee = referenceDepuisTitre(
      "Villa contemporaine très longue à proposer en référence"
    );
    expect(derivee.length).toBeLessThanOrEqual(LONGUEUR_REFERENCE_PLAN_MAX);
    expect(derivee.endsWith("-")).toBe(false);
  });

  it("accepte les références du format réel du catalogue", () => {
    expect(referenceValide("ST-VILLA-R1-PAD")).toBe(true);
    expect(referenceValide("ST-R4-ODZA-20")).toBe(true);
    expect(referenceValide("ST-DUPLEX-SIM")).toBe(true);
  });

  it("refuse une référence en minuscules, accentuée ou mal séparée", () => {
    expect(referenceValide("st-villa")).toBe(false);
    expect(referenceValide("ST-VILLÀ")).toBe(false);
    expect(referenceValide("ST_VILLA")).toBe(false);
    expect(referenceValide("-ST-VILLA")).toBe(false);
    expect(referenceValide("ST-VILLA-")).toBe(false);
    expect(referenceValide("ST--VILLA")).toBe(false);
    expect(referenceValide("ST VILLA")).toBe(false);
    expect(referenceValide("")).toBe(false);
  });

  it("refuse une référence trop courte ou trop longue", () => {
    expect(referenceValide("A")).toBe(false);
    expect(referenceValide("A".repeat(LONGUEUR_REFERENCE_PLAN_MAX + 1))).toBe(false);
  });

  it("explique un refus de référence, et se tait quand elle est valide", () => {
    expect(raisonRefusReference("st-villa")).toMatch(/référence/i);
    expect(raisonRefusReference("ST-VILLA-R1-PAD")).toBeNull();
  });
});

describe("Types de bâtiment", () => {
  it("reste la liste fermée du site, avec un libellé chacune", () => {
    expect(TYPES_BATIMENT).toEqual(["villa", "immeuble", "duplex", "terrain"]);
    for (const type of TYPES_BATIMENT) {
      expect(LIBELLES_TYPES_BATIMENT[type].length).toBeGreaterThan(0);
    }
  });
});

describe("Erreurs de saisie, champ par champ", () => {
  it("exige un titre de taille raisonnable", () => {
    expect(erreursSaisiePlan(saisieValide({ titre: "   " })).titre).toMatch(/titre/i);
    expect(
      erreursSaisiePlan(saisieValide({ titre: "A".repeat(LONGUEUR_TITRE_PLAN_MAX + 1) })).titre
    ).toMatch(/titre/i);
  });

  it("refuse un type de bâtiment hors de la liste fermée", () => {
    expect(erreursSaisiePlan(saisieValide({ typeBatiment: "gratte-ciel" as never })).typeBatiment).toBeDefined();
  });

  it("refuse un prix négatif, fractionnaire ou hors du plafond", () => {
    expect(erreursSaisiePlan(saisieValide({ prixFcfa: -1 })).prixFcfa).toMatch(/prix/i);
    expect(erreursSaisiePlan(saisieValide({ prixFcfa: 100.5 })).prixFcfa).toMatch(/prix/i);
    expect(erreursSaisiePlan(saisieValide({ prixFcfa: PRIX_FCFA_MAX + 1 })).prixFcfa).toMatch(
      /prix/i
    );
  });

  it("refuse des mesures négatives ou fractionnaires", () => {
    expect(erreursSaisiePlan(saisieValide({ superficieM2: -5 })).superficieM2).toBeDefined();
    expect(erreursSaisiePlan(saisieValide({ superficieM2: 12.5 })).superficieM2).toBeDefined();
    expect(erreursSaisiePlan(saisieValide({ nbNiveaux: -1 })).nbNiveaux).toBeDefined();
    expect(erreursSaisiePlan(saisieValide({ nbNiveaux: 1.5 })).nbNiveaux).toBeDefined();
    expect(erreursSaisiePlan(saisieValide({ nbChambres: -2 })).nbChambres).toBeDefined();
    expect(erreursSaisiePlan(saisieValide({ nbSallesDeBain: 0.5 })).nbSallesDeBain).toBeDefined();
  });

  it("refuse une description vide ou trop longue", () => {
    expect(erreursSaisiePlan(saisieValide({ description: "" })).description).toBeDefined();
    expect(
      erreursSaisiePlan(
        saisieValide({ description: "A".repeat(LONGUEUR_DESCRIPTION_PLAN_MAX + 1) })
      ).description
    ).toBeDefined();
    expect(erreursSaisiePlan(saisieValide({ description: null })).description).toBeUndefined();
  });

  it("borne les caractéristiques et refuse les doublons à casse près", () => {
    expect(
      erreursSaisiePlan(
        saisieValide({ caracteristiques: Array.from({ length: CARACTERISTIQUES_MAX + 1 }, (_, i) => `Trait ${i}`) })
      ).caracteristiques
    ).toMatch(/caractéristiques/i);

    expect(
      erreursSaisiePlan(saisieValide({ caracteristiques: ["Patio ventilé", "patio ventilé"] }))
        .caracteristiques
    ).toMatch(/deux fois/i);

    expect(
      erreursSaisiePlan(
        saisieValide({ caracteristiques: ["A".repeat(LONGUEUR_CARACTERISTIQUE_MAX + 1)] })
      ).caracteristiques
    ).toBeDefined();

    expect(erreursSaisiePlan(saisieValide({ caracteristiques: ["  "] })).caracteristiques).toBeDefined();
  });

  it("vérifie la couverture, le fichier et la galerie", () => {
    expect(
      erreursSaisiePlan(
        saisieValide({ couvertureMediaId: "pas-un-identifiant" })
      ).couvertureMediaId
    ).toBeDefined();

    expect(
      erreursSaisiePlan(saisieValide({ fichierMediaId: "pas-un-identifiant" })).fichierMediaId
    ).toBeDefined();

    expect(
      erreursSaisiePlan(
        saisieValide({
          galerie: [
            "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c04",
            "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c04",
          ],
        })
      ).galerie
    ).toMatch(/deux fois/i);

    expect(
      erreursSaisiePlan(
        saisieValide({
          couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c04",
          galerie: ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c04"],
        })
      ).galerie
    ).toMatch(/couverture/i);

    expect(
      erreursSaisiePlan(
        saisieValide({
          galerie: Array.from({ length: GALERIE_MAX + 1 }, (_, i) => {
            const suffixe = String(i).padStart(12, "0");
            return `c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b${suffixe}`;
          }),
        })
      ).galerie
    ).toMatch(/galerie/i);

    expect(erreursSaisiePlan(saisieValide({ galerie: ["faux"] })).galerie).toBeDefined();
  });

  it("ne dit rien quand la saisie est complète", () => {
    expect(erreursSaisiePlan(saisieValide())).toEqual({});
  });

  it("rend une seule raison, dans l'ordre où le formulaire présente les champs", () => {
    expect(CHAMPS_SAISIE_PLAN[0]).toBe("titre");
    expect(raisonRefusSaisiePlan(saisieValide({ titre: "", prixFcfa: -1 }))).toMatch(/titre/i);
    expect(raisonRefusSaisiePlan(saisieValide())).toBeNull();
  });
});

describe("Publication d'un plan", () => {
  it("refuse un plan archivé", () => {
    const refus = raisonRefusPublicationPlan(
      planValide({ statut: "ARCHIVE", supprimeLe: "2026-10-25T10:00:00.000Z" })
    );
    expect(refus).toMatch(/archivé/i);
  });

  it("refuse un plan sans titre, sans type ou sans prix valide", () => {
    expect(raisonRefusPublicationPlan(planValide({ titre: " " }))).toMatch(/titre/i);
    expect(raisonRefusPublicationPlan(planValide({ typeBatiment: "gratte-ciel" as never }))).toMatch(
      /type/i
    );
    expect(raisonRefusPublicationPlan(planValide({ prixFcfa: -1 }))).toMatch(/prix/i);
  });

  it("refuse un plan sans couverture : un catalogue vendu doit se montrer", () => {
    expect(raisonRefusPublicationPlan(planValide({ couvertureMediaId: null }))).toMatch(
      /couverture/i
    );
  });

  it("n'explique rien sur un plan publiable", () => {
    expect(raisonRefusPublicationPlan(planValide({ statut: "BROUILLON" }))).toBeNull();
  });
});

describe("Filtres et tri de la file de travail", () => {
  const plans = [
    planValide({
      id: "1f0a2b3c-4d5e-4f6a-8b9c-0d1e2f3a4b01",
      reference: "ST-VILLA-R1-PAD",
      titre: "Villa R+1 patio padouk",
      description: "Structure béton armé",
      typeBatiment: "villa",
      statut: "PUBLIE",
      publieLe: "2026-10-15T10:00:00.000Z",
      misAJourLe: "2026-10-20T09:00:00.000Z",
    }),
    planValide({
      id: "1f0a2b3c-4d5e-4f6a-8b9c-0d1e2f3a4b02",
      reference: "ST-R4-ODZA-20",
      titre: "Immeuble R+4 vingt logements",
      description: "Fondations profondes",
      typeBatiment: "immeuble",
      statut: "BROUILLON",
      misAJourLe: "2026-10-22T09:00:00.000Z",
    }),
    planValide({
      id: "1f0a2b3c-4d5e-4f6a-8b9c-0d1e2f3a4b03",
      reference: "ST-TERRAIN-Bastos",
      titre: "Terrain viabilisé Bastos",
      description: null,
      typeBatiment: "terrain",
      statut: "ARCHIVE",
      misAJourLe: "2026-10-18T09:00:00.000Z",
      supprimeLe: "2026-10-18T09:00:00.000Z",
      publieLe: null,
    }),
  ];

  it("recherche sans accents dans la référence, le titre et la description", () => {
    expect(filtrerPlans(plans, { recherche: "odza", type: null, statut: null })).toHaveLength(1);
    expect(filtrerPlans(plans, { recherche: "ODZA", type: null, statut: null })).toHaveLength(1);
    expect(filtrerPlans(plans, { recherche: "béton", type: null, statut: null })).toHaveLength(1);
    expect(filtrerPlans(plans, { recherche: "inconnu", type: null, statut: null })).toHaveLength(0);
  });

  it("filtre par type et par statut", () => {
    expect(
      filtrerPlans(plans, { recherche: "", type: "immeuble", statut: null })
    ).toHaveLength(1);
    expect(filtrerPlans(plans, { recherche: "", type: null, statut: "ARCHIVE" })).toHaveLength(1);
  });

  it("combine les filtres", () => {
    expect(
      filtrerPlans(plans, { recherche: "villa", type: "villa", statut: "PUBLIE" })
    ).toHaveLength(1);
    expect(
      filtrerPlans(plans, { recherche: "villa", type: "immeuble", statut: null })
    ).toHaveLength(0);
  });

  it("trie par dernière modification, puis titre", () => {
    const tries = trierPlans(plans);
    expect(tries.map((plan) => plan.reference)).toEqual([
      "ST-R4-ODZA-20",
      "ST-VILLA-R1-PAD",
      "ST-TERRAIN-Bastos",
    ]);
  });
});

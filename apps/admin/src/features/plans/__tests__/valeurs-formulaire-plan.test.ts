import { describe, expect, it } from "vitest";

import { PLANS_DEMO } from "@/fixtures/plans";

import {
  erreursFormulairePlan,
  referenceProposee,
  valeursDepuisPlan,
  valeursPlanVierges,
  versSaisieCreationPlan,
  versSaisiePlan,
} from "../valeurs-formulaire-plan";

import type { ValeursFormulairePlan } from "../valeurs-formulaire-plan";

/**
 * La couche de valeurs est la seule à convertir entre les champs HTML et les
 * types fermés du schéma. Un nombre à moitié tapé ne doit pas devenir valide
 * par accident, et une ligne vide de caractéristiques est une mise en forme,
 * pas une donnée.
 */
function valeurs(partiel: Partial<ValeursFormulairePlan> = {}): ValeursFormulairePlan {
  return {
    ...valeursPlanVierges(),
    reference: "ST-TEST-PLAN",
    titre: "Villa de test",
    typeBatiment: "villa",
    prixFcfa: "2500000",
    ...partiel,
  };
}

describe("valeurs du formulaire de plan", () => {
  it("rend des tableaux neufs à chaque formulaire vierge", () => {
    const premier = valeursPlanVierges();
    const second = valeursPlanVierges();

    premier.galerie.push("image");
    expect(second.galerie).toHaveLength(0);
    expect(premier.caracteristiques).toBe("");
  });

  it("préremplit depuis un plan, nombres et absences compris", () => {
    const plan = PLANS_DEMO[0]!;
    const projet = valeursDepuisPlan(plan);

    expect(projet.reference).toBe(plan.reference);
    expect(projet.prixFcfa).toBe(String(plan.prixFcfa));
    expect(projet.superficieM2).toBe(String(plan.superficieM2));
    expect(projet.description).toBe(plan.description);
    expect(projet.caracteristiques).toBe(plan.caracteristiques.join("\n"));
    expect(projet.couvertureMediaId).toBe(plan.couvertureMediaId);
    expect(projet.galerie).toEqual(plan.galerie);
    expect(projet.galerie).not.toBe(plan.galerie);
  });

  it("convertit les nombres et les absences vers la saisie", () => {
    const saisie = versSaisiePlan(
      valeurs({
        superficieM2: "340",
        nbNiveaux: "2",
        nbChambres: "",
        nbSallesDeBain: "4",
        description: "  ",
        couvertureMediaId: "",
        fichierMediaId: "",
      })
    );

    expect(saisie.superficieM2).toBe(340);
    expect(saisie.nbNiveaux).toBe(2);
    expect(saisie.nbChambres).toBeNull();
    expect(saisie.nbSallesDeBain).toBe(4);
    expect(saisie.description).toBeNull();
    expect(saisie.couvertureMediaId).toBeNull();
    expect(saisie.fichierMediaId).toBeNull();
  });

  it("laisse passer NaN quand un nombre est mal tapé, pour que le domaine explique", () => {
    const saisie = versSaisiePlan(valeurs({ prixFcfa: "2 500 000" }));

    expect(Number.isNaN(saisie.prixFcfa)).toBe(true);
  });

  it("découpe les caractéristiques une par ligne, sans ligne vide", () => {
    const saisie = versSaisiePlan(
      valeurs({ caracteristiques: "  Patio ventilé \n\n Menuiseries padouk  \n" })
    );

    expect(saisie.caracteristiques).toEqual(["Patio ventilé", "Menuiseries padouk"]);
  });

  it("ajoute la référence à la seule saisie de création", () => {
    const creation = versSaisieCreationPlan(valeurs({ reference: " ST-TEST-PLAN " }));

    expect(creation.reference).toBe("ST-TEST-PLAN");
    expect(versSaisiePlan(valeurs())).not.toHaveProperty("reference");
  });

  it("propose une référence dérivée du titre, en majuscules sans accents", () => {
    expect(referenceProposee("Villa R+2 Mfou — patio")).toBe("VILLA-R-2-MFOU-PATIO");
  });

  it("signale une référence invalide à la création seulement", () => {
    const creation = erreursFormulairePlan(valeurs({ reference: "st-test" }), "creation");
    const edition = erreursFormulairePlan(valeurs({ reference: "st-test" }), "edition");

    expect(creation.reference).toMatch(/Référence invalide/);
    expect(edition.reference).toBeUndefined();
  });

  it("remonte les erreurs du domaine, champ par champ", () => {
    const erreurs = erreursFormulairePlan(
      valeurs({ titre: "  ", prixFcfa: "", typeBatiment: "" }),
      "creation"
    );

    expect(erreurs.titre).toMatch(/Renseignez un titre/);
    expect(erreurs.prixFcfa).toMatch(/Renseignez un prix/);
    expect(erreurs.typeBatiment).toMatch(/Choisissez un type/);
  });
});

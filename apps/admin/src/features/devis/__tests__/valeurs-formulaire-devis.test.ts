import { describe, expect, it } from "vitest";

import { DEVIS_DEMO } from "@/fixtures/devis";

import {
  erreursFormulaireDevis,
  referenceProposee,
  valeursDepuisDevis,
  valeursDevisVierges,
  versSaisieCreationDevis,
  versSaisieDevis,
} from "../valeurs-formulaire-devis";

/**
 * La couche de valeurs convertit les chaînes des champs HTML vers le DTO, et
 * inversement. Un vide devient `null`, un montant mal tapé reste `NaN` pour
 * que le domaine l'explique, et la référence n'est jugée qu'à la création.
 */
describe("valeurs du formulaire de devis", () => {
  it("convertit un devis en valeurs et retour", () => {
    const devis = DEVIS_DEMO[0]!;
    const valeurs = valeursDepuisDevis(devis);

    expect(valeurs.reference).toBe(devis.reference);
    expect(valeurs.montantEstime).toBe(String(devis.montantEstime));
    expect(valeurs.montantFinal).toBe("");
    expect(valeurs.pdfMediaId).toBe("");

    const saisie = versSaisieDevis(valeurs);
    expect(saisie.clientNom).toBe(devis.clientNom);
    expect(saisie.montantEstime).toBe(devis.montantEstime);
    expect(saisie.montantFinal).toBeNull();
    expect(saisie.expiration).toBe(devis.expiration);
  });

  it("transforme les champs facultatifs vides en null", () => {
    const saisie = versSaisieDevis({
      ...valeursDevisVierges(),
      clientNom: "Client",
      montantEstime: "1000",
    });

    expect(saisie.leadId).toBeNull();
    expect(saisie.clientEmail).toBeNull();
    expect(saisie.clientTelephone).toBeNull();
    expect(saisie.montantFinal).toBeNull();
    expect(saisie.expiration).toBeNull();
    expect(saisie.pdf).toBeNull();
    expect(saisie.notes).toBeNull();
    expect(saisie.historique).toBeNull();
  });

  it("laisse un montant illisible devenir NaN, pour que le domaine le refuse", () => {
    const saisie = versSaisieDevis({
      ...valeursDevisVierges(),
      clientNom: "Client",
      montantEstime: "4 500 000",
    });

    expect(Number.isNaN(saisie.montantEstime)).toBe(true);
    expect(erreursFormulaireDevis({
      ...valeursDevisVierges(),
      clientNom: "Client",
      montantEstime: "4 500 000",
    }, "creation").montantEstime).toBeDefined();
  });

  it("exige une référence valide seulement à la création", () => {
    const valeurs = {
      ...valeursDevisVierges(),
      reference: "dv-001",
      clientNom: "Client",
      montantEstime: "1000",
    };

    expect(erreursFormulaireDevis(valeurs, "creation").reference).toBeDefined();
    expect(erreursFormulaireDevis(valeurs, "edition").reference).toBeUndefined();
  });

  it("refuse une date d'expiration impossible", () => {
    const erreurs = erreursFormulaireDevis(
      {
        ...valeursDevisVierges(),
        reference: "DV-2026-001",
        clientNom: "Client",
        montantEstime: "1000",
        expiration: "2026-02-31",
      },
      "creation"
    );

    expect(erreurs.expiration).toMatch(/expiration/i);
  });

  it("propose une référence depuis le nom du client", () => {
    expect(referenceProposee("M. Diaw Bâtiment")).toBe("M-DIAW-BATIMENT");
  });

  it("construit une saisie de création avec la référence nettoyée", () => {
    const saisie = versSaisieCreationDevis({
      ...valeursDevisVierges(),
      reference: "  DV-2026-010  ",
      clientNom: "Client",
      montantEstime: "1000",
    });

    expect(saisie.reference).toBe("DV-2026-010");
  });
});

import { describe, expect, it } from "vitest";

import {
  actionsCommandePossibles,
  actionsPaiementPossibles,
  auMoinsUneLecture,
  capacitesCommerce,
} from "../capacites";

/**
 * Les capacités séparent la lecture des commandes, la lecture des paiements,
 * la gestion des statuts, la réconciliation et le remboursement. Le chef de
 * projet n’a aucun accès aux données financières.
 */
describe("capacités du module Commerce", () => {
  it("donne tous les droits à un administrateur", () => {
    expect(capacitesCommerce("ADMIN")).toEqual({
      lireCommandes: true,
      lirePaiements: true,
      gererCommandes: true,
      reconcilierPaiements: true,
      rembourserPaiements: true,
    });
  });

  it("ferme tout au chef de projet, qui n’a pas à voir les encaissements", () => {
    const capacites = capacitesCommerce("CHEF_DE_PROJET");

    expect(capacites).toEqual({
      lireCommandes: false,
      lirePaiements: false,
      gererCommandes: false,
      reconcilierPaiements: false,
      rembourserPaiements: false,
    });
    expect(auMoinsUneLecture(capacites)).toBe(false);
  });

  it("ferme tout au client", () => {
    const capacites = capacitesCommerce("CLIENT");

    expect(auMoinsUneLecture(capacites)).toBe(false);
    expect(actionsCommandePossibles(capacites)).toBe(false);
    expect(actionsPaiementPossibles(capacites)).toBe(false);
  });

  it("distingue les actions de ligne des lectures", () => {
    const lecture = {
      ...capacitesCommerce("ADMIN"),
      gererCommandes: false,
      reconcilierPaiements: false,
      rembourserPaiements: false,
    };

    expect(auMoinsUneLecture(lecture)).toBe(true);
    expect(actionsCommandePossibles(lecture)).toBe(false);
    expect(actionsPaiementPossibles(lecture)).toBe(false);
    expect(actionsPaiementPossibles({ ...lecture, rembourserPaiements: true })).toBe(
      true
    );
  });
});

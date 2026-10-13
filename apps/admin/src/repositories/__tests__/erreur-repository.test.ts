import { describe, expect, it } from "vitest";

import { ErreurRepository, estErreurRepository, normaliserErreur } from "../erreur-repository";

/**
 * Toute cause peut remonter d'un transport : rejet `fetch`, exception levée
 * par un sérialiseur, promesse rejetée avec une simple string. Les écrans ne
 * doivent jamais afficher « undefined » : la cause est ramenée à une erreur
 * de code connu, seul format que la machine d'états sait interpréter.
 */
describe("normalisation des causes de transport", () => {
  it("conserve une ErreurRepository déjà normalisée", () => {
    const source = new ErreurRepository("FORBIDDEN", "Permission insuffisante");
    expect(normaliserErreur(source)).toBe(source);
  });

  it("ramène une cause inconnue à INTERNAL", () => {
    const erreur = normaliserErreur(new Error("boom"));
    expect(erreur.code).toBe("INTERNAL");
    expect(erreur.message).toBe("boom");
  });

  it("n'écrase pas le message d'une cause sans type", () => {
    expect(normaliserErreur("panne").message).toBe("panne");
  });

  it("produit une erreur identifiante pour une cause nulle", () => {
    const erreur = normaliserErreur(null);
    expect(estErreurRepository(erreur)).toBe(true);
    expect(erreur.message.length).toBeGreaterThan(0);
  });
});

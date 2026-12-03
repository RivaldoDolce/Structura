import { describe, expect, it } from "vitest";

import { MODULES } from "@/types/navigation";

import { ROUTE_PAR_MODULE } from "../routes-modules";

/**
 * La route d'un module est demandée, jamais recopiée.
 *
 * Le tableau de bord et la palette ont besoin d'envoyer l'opérateur sur la
 * file d'un module. Si chacun écrivait son chemin, un renommage dans la
 * navigation laisserait des liens morts — silencieux, donc durables. Cette
 * table est dérivée de `NAVIGATION` : elle ne peut pas être en retard.
 */
describe("ROUTE_PAR_MODULE", () => {
  it("connaît une route pour chaque module déclaré", () => {
    expect(Object.keys(ROUTE_PAR_MODULE).sort()).toEqual([...MODULES].sort());
  });

  it("n'offre aucune route vuide", () => {
    for (const module of MODULES) {
      expect(ROUTE_PAR_MODULE[module]).toMatch(/^\//);
    }
  });

  it("désigne la liste du module, pas un écran de saisie", () => {
    // Un lien depuis un compteur doit mener à la file consultable.
    expect(ROUTE_PAR_MODULE.leads).toBe("/leads");
    expect(ROUTE_PAR_MODULE.devis).toBe("/devis");
    expect(ROUTE_PAR_MODULE.commandes).toBe("/commandes");
    expect(ROUTE_PAR_MODULE.contenus).toBe("/contenus");
  });
});

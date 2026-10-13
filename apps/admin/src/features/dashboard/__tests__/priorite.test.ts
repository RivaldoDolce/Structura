import { describe, expect, it } from "vitest";

import { LIBELLES_PRIORITE, trierParPriorite } from "../priorite";
import type { ActionATraiter, PrioriteAction } from "@/schemas/admin";

/**
 * L'ordre de la file est une décision métier, pas un détail d'affichage :
 * c'est elle qui dit ce que l'opérateur traite en premier.
 */
function action(id: string, priorite: PrioriteAction): ActionATraiter {
  return {
    id,
    module: "leads",
    type: "LEAD",
    libelle: `Action ${id}`,
    detail: "détail",
    priorite,
  };
}

describe("tri de la file d'attente", () => {
  it("place les priorités hautes devant les normales et les basses", () => {
    const triee = trierParPriorite([
      action("c", "BASSE"),
      action("a", "HAUTE"),
      action("b", "MOYENNE"),
    ]);

    expect(triee.map((entree) => entree.priorite)).toEqual(["HAUTE", "MOYENNE", "BASSE"]);
  });

  it("départage à priorité égale par identifiant, pour un ordre stable", () => {
    const triee = trierParPriorite([action("b", "HAUTE"), action("a", "HAUTE")]);
    expect(triee.map((entree) => entree.id)).toEqual(["a", "b"]);
  });

  it("ne modifie pas le tableau reçu", () => {
    const actions = [action("b", "BASSE"), action("a", "HAUTE")];
    trierParPriorite(actions);
    expect(actions.map((entree) => entree.id)).toEqual(["b", "a"]);
  });

  it("étiquette chaque priorité en toutes lettres, jamais par une couleur seule", () => {
    for (const priorite of ["HAUTE", "MOYENNE", "BASSE"] as const) {
      expect(LIBELLES_PRIORITE[priorite].length).toBeGreaterThan(0);
    }
  });
});

import { describe, expect, it } from "vitest";

import { schemaSectionMetier } from "../section";
import { SECTIONS_DEMO } from "@/fixtures/sections";

/**
 * Frontière de validation des sections. Une réponse de transport ne doit
 * jamais atteindre un écran sans être passée ici : c'est le seul endroit où
 * une donnée extérieure perd le droit d'exister.
 */
const sectionComplete = {
  ...SECTIONS_DEMO[0],
  resume: null,
  description: null,
  publieLe: null,
  supprimeLe: null,
};

describe("schéma d'une section", () => {
  it("accepte une section complète et rend ses compteurs entiers", () => {
    const lue = schemaSectionMetier.parse(sectionComplete);
    expect(lue.nbCategories).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(lue.ordre)).toBe(true);
  });

  it("refuse un code technique vide : c'est l'identité stable de la ligne", () => {
    expect(schemaSectionMetier.safeParse({ ...sectionComplete, code: "" }).success).toBe(false);
  });

  it("refuse un slug qui ne tiendrait pas dans une URL", () => {
    expect(schemaSectionMetier.safeParse({ ...sectionComplete, slug: "Ébénisterie" }).success).toBe(
      false
    );
    expect(schemaSectionMetier.safeParse({ ...sectionComplete, slug: "mobilier--" }).success).toBe(
      false
    );
  });

  it("refuse un identifiant qui n'est pas un UUID", () => {
    expect(schemaSectionMetier.safeParse({ ...sectionComplete, id: "section-1" }).success).toBe(
      false
    );
  });

  it("refuse un compteur négatif ou fractionnaire", () => {
    expect(schemaSectionMetier.safeParse({ ...sectionComplete, nbCategories: -1 }).success).toBe(
      false
    );
    expect(schemaSectionMetier.safeParse({ ...sectionComplete, nbContenus: 1.5 }).success).toBe(
      false
    );
  });

  it("refuse une date illisible plutôt que de l'accepter tacitement", () => {
    expect(schemaSectionMetier.safeParse({ ...sectionComplete, misAJourLe: "hier" }).success).toBe(
      false
    );
  });

  it("accepte un résumé absent : il n'est pas un champ obligatoire", () => {
    expect(schemaSectionMetier.safeParse({ ...sectionComplete, resume: null }).success).toBe(true);
  });
});

import { describe, expect, it } from "vitest";

import { schemaSaisieCreationSection, schemaSaisieSection, schemaSectionMetier } from "../section";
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

/**
 * Saisie d'une section : le formulaire et le dépôt partagent ces schémas, donc
 * le service refuse exactement ce que l'écran annonce comme refusable.
 */
const saisieValide = {
  nom: "Menuiserie intérieure",
  slug: "menuiserie-interieure",
  resume: "Portes, claustras et habillages sur mesure.",
  description: null,
  ordre: 3,
  afficherDansNavigation: true,
};

describe("schéma de saisie d'une section", () => {
  it("accepte une saisie complète", () => {
    expect(schemaSaisieSection.safeParse(saisieValide).success).toBe(true);
  });

  it("rogne les espaces avant de juger : coller un nom ne doit pas le rendre invalide", () => {
    const lue = schemaSaisieSection.parse({ ...saisieValide, nom: "  Menuiserie  " });
    expect(lue.nom).toBe("Menuiserie");
  });

  it("refuse un nom trop court, un slug capitalisé ou un ordre fractionnaire", () => {
    expect(schemaSaisieSection.safeParse({ ...saisieValide, nom: "a" }).success).toBe(false);
    expect(schemaSaisieSection.safeParse({ ...saisieValide, slug: "Menuiserie" }).success).toBe(
      false
    );
    expect(schemaSaisieSection.safeParse({ ...saisieValide, ordre: 0.5 }).success).toBe(false);
  });

  it("refuse un résumé présent mais vide : vide et absent ne sont pas la même chose", () => {
    expect(schemaSaisieSection.safeParse({ ...saisieValide, resume: "   " }).success).toBe(false);
    expect(schemaSaisieSection.safeParse({ ...saisieValide, resume: null }).success).toBe(true);
  });

  it("refuse une saisie sans les champs obligatoires, jamais en les complétant", () => {
    expect(schemaSaisieSection.safeParse({ nom: "Sans le reste" }).success).toBe(false);
  });
});

describe("schéma de création d'une section", () => {
  it("exige le code technique : une section sans identité stable n'entre pas dans les données", () => {
    expect(
      schemaSaisieCreationSection.safeParse({ ...saisieValide, code: "MENUISERIE" }).success
    ).toBe(true);
    expect(schemaSaisieCreationSection.safeParse(saisieValide).success).toBe(false);
  });

  it("refuse un code accentué, minuscule ou mal séparé", () => {
    for (const code of ["Menuiserie", "MENUISERIE-INTERIEURE", "_MENUISERIE", "MENUISERIE__A"]) {
      expect(
        schemaSaisieCreationSection.safeParse({ ...saisieValide, code }).success,
        `code accepté à tort : ${code}`
      ).toBe(false);
    }
  });
});

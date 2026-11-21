import { describe, expect, it } from "vitest";

import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { chargerReferences } from "@/features/references-editoriales";

const INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const EBENISTERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02";
const IMMOBILIER = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03";

/**
 * Le référentiel est lu une fois par écran : sections et catégories changent
 * rarement, et une requête par ligne de table ferait clignoter la liste à
 * chaque frappe. Ces tests vérifient le groupement et les index de lecture.
 */
describe("chargerReferences", () => {
  it("charge les sections et leurs catégories en une passe", async () => {
    const references = await chargerReferences(new MockAdminRepository());

    expect(references.sections).toHaveLength(3);
    expect(references.categoriesParSection.get(INGENIERIE)).toHaveLength(4);
    expect(references.categoriesParSection.get(EBENISTERIE)).toHaveLength(2);
    expect(references.categoriesParSection.get(IMMOBILIER)).toEqual([]);
  });

  it("indexe sections et catégories par identifiant", async () => {
    const references = await chargerReferences(new MockAdminRepository());

    expect(references.sectionsParId.get(INGENIERIE)?.code).toBe("INGENIERIE");
    expect(references.categoriesParId.get("a1b2c3d4-1111-4aaa-8aaa-111111111111")?.nom).toBe(
      "Gros oeuvre"
    );
    expect(references.categoriesParId.get("inconnue")).toBeUndefined();
  });

  it("ne partage pas les tableaux avec le dépôt", async () => {
    const references = await chargerReferences(new MockAdminRepository());
    const categories = references.categoriesParSection.get(INGENIERIE)!;

    categories[0]!.nom = "Traficoté";
    const seconde = await chargerReferences(new MockAdminRepository());
    expect(seconde.categoriesParSection.get(INGENIERIE)?.[0]?.nom).not.toBe("Traficoté");
  });
});

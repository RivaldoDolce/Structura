import type { AdminRepository } from "@/repositories/admin-repository";
import type { Categorie } from "@/schemas/categorie";
import type { SectionMetier } from "@/schemas/section";

/**
 * Référentiel des écrans éditoriaux.
 *
 * Sections et catégories changent rarement, mais chaque ligne de la table a
 * besoin de leurs noms : les charger une fois par écran évite une requête par
 * ligne et un clignotement à chaque frappe. Les index sont construits ici, pas
 * dans les composants, pour que deux écrans ne recomposent pas deux fois la
 * même carte d'identité.
 *
 * Le DTO d'un contenu ne porte volontairement pas `sectionNom` : un nom
 * recopié dans chaque contenu vieillirait dès le premier renommage. La
 * projection se fait à l'affichage, à partir de cette source unique.
 */
export interface ReferencesEditoriales {
  sections: SectionMetier[];
  categoriesParSection: ReadonlyMap<string, readonly Categorie[]>;
  categoriesParId: ReadonlyMap<string, Categorie>;
  sectionsParId: ReadonlyMap<string, SectionMetier>;
}

export async function chargerReferences(depot: AdminRepository): Promise<ReferencesEditoriales> {
  const sections = await depot.listSections();
  const entrees = await Promise.all(
    sections.map(async (section) => [section.id, await depot.listCategories(section.id)] as const)
  );

  const categoriesParSection = new Map<string, readonly Categorie[]>(entrees);
  const categoriesParId = new Map<string, Categorie>();
  for (const [, categories] of entrees) {
    for (const categorie of categories) {
      categoriesParId.set(categorie.id, categorie);
    }
  }

  return {
    sections,
    categoriesParSection,
    categoriesParId,
    sectionsParId: new Map(sections.map((section) => [section.id, section] as const)),
  };
}

/** Catégories d'une section, ou liste vide : l'écran n'a jamais à tester `undefined`. */
export function categoriesDe(
  references: ReferencesEditoriales,
  sectionId: string
): readonly Categorie[] {
  return references.categoriesParSection.get(sectionId) ?? [];
}

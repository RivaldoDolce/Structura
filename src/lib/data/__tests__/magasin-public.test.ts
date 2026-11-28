import { describe, expect, it } from "vitest";

import { MagasinPublic } from "../magasin-public";
import type { SourcePublique } from "../source-publique";
import type {
  BienImmobilierPublic,
  CategoriePublique,
  PlanPublic,
  ProjetPortfolioPublic,
  SectionPublique,
} from "../types-publics";

/**
 * Source factice : elle permet de prouver les règles du magasin sans
 * dépendre du contenu de démonstration. Chaque test ne remplit que la
 * lecture qui l'intéresse.
 */
function sourceFactice(
  donnees: Partial<{
    plans: PlanPublic[];
    biens: BienImmobilierPublic[];
    projets: ProjetPortfolioPublic[];
    sections: SectionPublique[];
    categories: CategoriePublique[];
  }> = {}
): SourcePublique {
  return {
    listerPlans: async () => donnees.plans ?? [],
    listerBiensImmobiliers: async () => donnees.biens ?? [],
    listerProjetsPortfolio: async () => donnees.projets ?? [],
    listerSections: async () => donnees.sections ?? [],
    listerCategories: async () => donnees.categories ?? [],
  };
}

function plan(reference: string, publie = true): PlanPublic {
  return {
    reference,
    titre: `Plan ${reference}`,
    typeBatiment: "villa",
    prixFcfa: 1_000_000,
    imageUrl: "/photos/immobilier/04-79_villa-patio-padouk-facade.png",
    altPhoto: `Façade du plan ${reference}`,
    galerie: ["/photos/immobilier/04-76_villa-achevee-integration-paysagere.png"],
    publie,
  };
}

function bien(reference: string, publie = true): BienImmobilierPublic {
  return {
    reference,
    titre: `Bien ${reference}`,
    type: "VENTE",
    localisation: "Yaoundé",
    prixFcfa: 10_000_000,
    publie,
  };
}

function projet(slug: string, publie = true): ProjetPortfolioPublic {
  return {
    id: slug,
    title: `Projet ${slug}`,
    description: "Une réalisation de démonstration.",
    imageUrl: "/photos/immobilier/04-46_villa-bastos-jour.png",
    location: "Yaoundé",
    year: "2025",
    surface: "120 m²",
    slug,
    publie,
  };
}

function section(slug: string, ordre: number, publie = true): SectionPublique {
  return {
    id: `id-${slug}`,
    nom: `Section ${slug}`,
    slug,
    resume: `Résumé ${slug}`,
    ordre,
    afficherDansNavigation: true,
    publie,
  };
}

function categorie(
  sectionId: string,
  slug: string,
  ordre: number,
  publie = true
): CategoriePublique {
  return {
    id: `id-${slug}`,
    sectionId,
    parentId: null,
    nom: `Catégorie ${slug}`,
    slug,
    ordre,
    publie,
  };
}

describe("plans publics", () => {
  const source = sourceFactice({
    plans: [plan("ST-C"), plan("ST-A", false), plan("ST-B")],
  });

  it("ne rend que les plans publiés, triés par référence", async () => {
    const plans = await new MagasinPublic(source).listerPlansPublies();

    expect(plans.map((element) => element.reference)).toEqual(["ST-B", "ST-C"]);
    expect(plans.every((element) => element.publie)).toBe(true);
  });

  it("rend des copies : une page ne corrompt pas la source", async () => {
    const magasin = new MagasinPublic(source);
    const premiers = await magasin.listerPlansPublies();

    premiers[0]!.titre = "Titre trafiqué";
    premiers[0]!.galerie!.push("/photos/immobilier/04-77_sejour-contemporain-lumiere.png");

    const seconds = await magasin.listerPlansPublies();
    expect(seconds[0]!.titre).toBe("Plan ST-B");
    expect(seconds[0]!.galerie).toHaveLength(1);
  });

  it("trouve une référence publiée, sans tenir compte de la casse ni des espaces", async () => {
    const magasin = new MagasinPublic(source);

    expect((await magasin.trouverPlan(" st-b "))?.reference).toBe("ST-B");
    expect(await magasin.trouverPlan("ST-A")).toBeUndefined();
    expect(await magasin.trouverPlan("INCONNU")).toBeUndefined();
    expect(await magasin.trouverPlan("")).toBeUndefined();
    expect(await magasin.trouverPlan("X".repeat(65))).toBeUndefined();
    expect(await magasin.trouverPlan("ST-B<script>")).toBeUndefined();
  });
});

describe("biens et projets publics", () => {
  it("ne rend que les biens publiés", async () => {
    const magasin = new MagasinPublic(
      sourceFactice({ biens: [bien("IM-1"), bien("IM-2", false)] })
    );
    const biens = await magasin.listerBiensImmobilierPublies();

    expect(biens.map((element) => element.reference)).toEqual(["IM-1"]);
  });

  it("ne rend que les projets publiés", async () => {
    const magasin = new MagasinPublic(
      sourceFactice({ projets: [projet("villa"), projet("brouillon", false)] })
    );
    const projets = await magasin.listerProjetsPortfolioPublies();

    expect(projets.map((element) => element.slug)).toEqual(["villa"]);
  });
});

describe("sections et catégories publiques", () => {
  it("trie les sections publiées par ordre puis par nom", async () => {
    const magasin = new MagasinPublic(
      sourceFactice({
        sections: [section("zebra", 2), section("alpha", 1), section("cachee", 0, false)],
      })
    );
    const sections = await magasin.listerSectionsPubliees();

    expect(sections.map((element) => element.slug)).toEqual(["alpha", "zebra"]);
  });

  it("filtre les catégories par section et par publication", async () => {
    const magasin = new MagasinPublic(
      sourceFactice({
        categories: [
          categorie("section-a", "fondations", 1),
          categorie("section-a", "gros-oeuvre", 0, false),
          categorie("section-b", "tables", 0),
        ],
      })
    );
    const categories = await magasin.listerCategoriesPubliees("section-a");

    expect(categories.map((element) => element.slug)).toEqual(["fondations"]);
  });

  it("rend des copies de catégories", async () => {
    const magasin = new MagasinPublic(
      sourceFactice({ categories: [categorie("section-a", "tables", 0)] })
    );
    const premieres = await magasin.listerCategoriesPubliees();
    premieres[0]!.nom = "Nom trafiqué";

    const secondes = await magasin.listerCategoriesPubliees();
    expect(secondes[0]!.nom).toBe("Catégorie tables");
  });
});

describe("contrat de source", () => {
  it("propage une erreur de transport au lieu de rendre une liste vide", async () => {
    const magasin = new MagasinPublic({
      ...sourceFactice(),
      listerPlans: async () => {
        throw new Error("API indisponible");
      },
    });

    await expect(magasin.listerPlansPublies()).rejects.toThrow("API indisponible");
  });
});

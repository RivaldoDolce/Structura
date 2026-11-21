import { describe, expect, it } from "vitest";

import { CategoriesEnMemoire } from "../categories-en-memoire";
import { ErreurRepository } from "../erreur-repository";

import type { Categorie } from "@/schemas/categorie";

/**
 * Magasin en memoire des categories : il se comporte comme le fera l'API.
 * Unicites par parent (slug, position), profondeur recalculee au
 * deplacement, refus d'une categorie archivee — avec les codes qui
 * correspondront aux reponses HTTP.
 */
const SECTION_A = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const SECTION_B = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02";

function categorie(partiel: Partial<Categorie> = {}): Categorie {
  return {
    id: "c1d2e3f4-1234-4abc-8def-1234567890ab",
    sectionId: SECTION_A,
    parentId: null,
    profondeur: 0,
    nom: "Gros oeuvre",
    slug: "gros-oeuvre",
    description: null,
    ordre: 0,
    actif: true,
    publie: false,
    nbContenus: 0,
    creeLe: "2026-09-01T08:00:00.000Z",
    misAJourLe: "2026-09-28T07:15:00.000Z",
    publieLe: null,
    supprimeLe: null,
    ...partiel,
  };
}

const RACINE_A = categorie();
const RACINE_B = categorie({
  id: "d1d2e3f4-1234-4abc-8def-1234567890ab",
  nom: "Second oeuvre",
  slug: "second-oeuvre",
  ordre: 1,
});
const ENFANT_A1 = categorie({
  id: "e1d2e3f4-1234-4abc-8def-1234567890ab",
  parentId: RACINE_A.id,
  profondeur: 1,
  nom: "Fondations",
  slug: "fondations",
  ordre: 0,
});

function magasin(source: readonly Categorie[] = [RACINE_A, RACINE_B, ENFANT_A1]) {
  return new CategoriesEnMemoire(source);
}

async function codeDe(promesse: Promise<unknown>): Promise<string> {
  try {
    await promesse;
  } catch (cause) {
    if (cause instanceof ErreurRepository) {
      return cause.code;
    }
    throw cause;
  }
  throw new Error("La promesse aurait du etre refusee.");
}

describe("CategoriesEnMemoire — lecture", () => {
  it("liste les categories d'une section, racines puis enfants tries", async () => {
    const liste = await magasin().lister(SECTION_A);
    expect(liste.map((c) => c.id)).toEqual([RACINE_A.id, ENFANT_A1.id, RACINE_B.id]);
  });

  it("ne melange jamais deux sections", async () => {
    const dep = magasin([RACINE_A, categorie({ id: "b1d2e3f4-1234-4abc-8def-1234567890ab", sectionId: SECTION_B, nom: "Autre", slug: "autre", ordre: 0 })]);
    expect(await dep.lister(SECTION_B)).toHaveLength(1);
  });
});

describe("CategoriesEnMemoire — creation", () => {
  it("cree une racine en brouillon, a la fin de la file", async () => {
    const creee = await magasin().creer({
      sectionId: SECTION_A,
      parentId: null,
      nom: "Toiture",
      slug: "toiture",
      description: null,
      ordre: 7,
    });
    expect(creee.profondeur).toBe(0);
    expect(creee.publie).toBe(false);
  });

  it("cree une sous-categorie a profondeur 1", async () => {
    const creee = await magasin().creer({
      sectionId: SECTION_A,
      parentId: RACINE_B.id,
      nom: "Menuiserie",
      slug: "menuiserie",
      description: null,
      ordre: 0,
    });
    expect(creee.profondeur).toBe(1);
  });

  it("refuse un slug deja pris sous le meme parent (CONFLICT)", async () => {
    const code = await codeDe(
      magasin().creer({
        sectionId: SECTION_A,
        parentId: null,
        nom: "sosie",
        slug: "gros-oeuvre",
        description: null,
        ordre: 9,
      })
    );
    expect(code).toBe("CONFLICT");
  });

  it("accepte le meme slug sous un autre parent", async () => {
    const creee = await magasin().creer({
      sectionId: SECTION_A,
      parentId: RACINE_A.id,
      nom: "sosie",
      slug: "second-oeuvre",
      description: null,
      ordre: 5,
    });
    expect(creee.slug).toBe("second-oeuvre");
  });
});

describe("CategoriesEnMemoire — deplacement", () => {
  it("deplace une categorie et recalcule sa profondeur", async () => {
    const dep = magasin();
    const deplacee = await dep.deplacer(ENFANT_A1.id, { parentId: RACINE_B.id, ordre: 0 });
    expect(deplacee.parentId).toBe(RACINE_B.id);
    expect(deplacee.profondeur).toBe(1);
  });

  it("echange les ordres avec la voisine qui occupait la destination", async () => {
    const dep = magasin();
    const deplacee = await dep.deplacer(RACINE_A.id, { parentId: null, ordre: 1 });
    expect(deplacee.ordre).toBe(1);

    const racines = (await dep.lister(SECTION_A)).filter((c) => c.parentId === null);
    expect(racines.map((c) => c.id)).toEqual([RACINE_B.id, RACINE_A.id]);
    // Unicite preservee : deux memes rangs rendraient l'ordre indefinissable.
    expect(new Set(racines.map((c) => c.ordre)).size).toBe(2);
  });

  it("refuse un cycle (VALIDATION_ERROR), pas un conflit", async () => {
    const code = await codeDe(magasin().deplacer(RACINE_A.id, { parentId: ENFANT_A1.id, ordre: 0 }));
    expect(code).toBe("VALIDATION_ERROR");
  });

  it("refuse de depasser la profondeur 2", async () => {
    const petit = categorie({
      id: "f1d2e3f4-1234-4abc-8def-1234567890ab",
      parentId: ENFANT_A1.id,
      profondeur: 2,
      nom: "Semelles",
      slug: "semelles",
      ordre: 0,
    });
    const dep = magasin([RACINE_A, RACINE_B, ENFANT_A1, petit]);
    const code = await codeDe(dep.deplacer(RACINE_B.id, { parentId: petit.id, ordre: 0 }));
    expect(code).toBe("VALIDATION_ERROR");
  });
});

describe("CategoriesEnMemoire — publication et archivage", () => {
  it("publie une categorie et horodate", async () => {
    const publiee = await magasin().publier(RACINE_B.id);
    expect(publiee.publie).toBe(true);
    expect(publiee.publieLe).not.toBeNull();
  });

  it("depublie sans effacer la ligne", async () => {
    const dep = magasin();
    await dep.publier(RACINE_B.id);
    const depubliee = await dep.depublier(RACINE_B.id);
    expect(depubliee.publie).toBe(false);
    expect(depubliee.publieLe).toBeNull();
  });

  it("archive en doux : la ligne reste, le statut s'efface", async () => {
    const archivee = await magasin().archiver(RACINE_A.id);
    expect(archivee.supprimeLe).not.toBeNull();
    expect(archivee.publie).toBe(false);
  });

  it("refuse de publier une categorie archivee (CONFLICT)", async () => {
    const dep = magasin();
    await dep.archiver(RACINE_B.id);
    const code = await codeDe(dep.publier(RACINE_B.id));
    expect(code).toBe("CONFLICT");
  });
});

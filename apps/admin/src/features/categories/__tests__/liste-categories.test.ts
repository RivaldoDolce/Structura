import { describe, expect, it } from "vitest";

import {
  apresDeplacement,
  cheminAncestres,
  fratrieDe,
  remplacerCategorie,
  voisineDeplacee,
} from "../liste-categories";

import type { Categorie } from "@/schemas/categorie";

const SECTION = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";

/** Catégorie de test : seuls les champs utilisés par les helpers comptent. */
function categorie(partiel: Partial<Categorie> = {}): Categorie {
  return {
    id: "c1d2e3f4-1234-4abc-8def-1234567890ab",
    sectionId: SECTION,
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
const ENFANT_A = categorie({
  id: "e1d2e3f4-1234-4abc-8def-1234567890ab",
  parentId: RACINE_A.id,
  profondeur: 1,
  nom: "Fondations",
  slug: "fondations",
  ordre: 0,
});

describe("remplacerCategorie", () => {
  it("remplace la ligne que le service a renvoyée, et elle seule", () => {
    const modifiee = { ...RACINE_B, nom: "Second oeuvre revisite" };
    const resultat = remplacerCategorie([RACINE_A, RACINE_B, ENFANT_A], modifiee);
    expect(resultat.map((c) => c.nom)).toEqual(["Gros oeuvre", "Second oeuvre revisite", "Fondations"]);
  });

  it("n'ajoute jamais une catégorie inconnue à la liste affichée", () => {
    const inconnue = categorie({ id: "f1d2e3f4-1234-4abc-8def-1234567890ab", nom: "Inconnue" });
    const resultat = remplacerCategorie([RACINE_A, RACINE_B], inconnue);
    expect(resultat).toHaveLength(2);
  });
});

describe("fratrieDe", () => {
  it("retourne les sœurs du même parent, triées par ordre, catégorie comprise", () => {
    const fratrie = fratrieDe(RACINE_A, [ENFANT_A, RACINE_B, RACINE_A]);
    expect(fratrie.map((c) => c.id)).toEqual([RACINE_A.id, RACINE_B.id]);
  });
});

describe("voisineDeplacee", () => {
  const fratrie = [RACINE_A, RACINE_B];

  it("renvoie la voisine dans le sens demandé", () => {
    expect(voisineDeplacee(fratrie, 0, 1)?.id).toBe(RACINE_B.id);
    expect(voisineDeplacee(fratrie, 1, -1)?.id).toBe(RACINE_A.id);
  });

  it("renvoie null aux deux butées de la fratrie", () => {
    expect(voisineDeplacee(fratrie, 0, -1)).toBeNull();
    expect(voisineDeplacee(fratrie, 1, 1)).toBeNull();
  });

  it("renvoie null pour un rang hors fratrie", () => {
    expect(voisineDeplacee(fratrie, 5, 1)).toBeNull();
    expect(voisineDeplacee([], 0, 1)).toBeNull();
  });
});

describe("apresDeplacement", () => {
  it("échange les ordres de la déplacée et de l'occupante", () => {
    const deplacee = { ...RACINE_A, ordre: 1 };
    const resultat = apresDeplacement([RACINE_A, RACINE_B, ENFANT_A], deplacee, 0);

    expect(resultat.find((c) => c.id === RACINE_A.id)?.ordre).toBe(1);
    expect(resultat.find((c) => c.id === RACINE_B.id)?.ordre).toBe(0);
    // La fille suit sa mère : son ordre parmi ses propres sœurs n'a pas bougé.
    expect(resultat.find((c) => c.id === ENFANT_A.id)?.ordre).toBe(0);
  });

  it("ne touche à aucune autre ligne", () => {
    const deplacee = { ...RACINE_A, ordre: 1 };
    const resultat = apresDeplacement([RACINE_A, RACINE_B], deplacee, 0);
    expect(resultat).toHaveLength(2);
  });
});

describe("cheminAncestres", () => {
  it("remonte du parent direct jusqu'à la racine", () => {
    const petit = categorie({
      id: "a1d2e3f4-1234-4abc-8def-1234567890ab",
      parentId: ENFANT_A.id,
      profondeur: 2,
      nom: "Semelles",
      slug: "semelles",
      ordre: 0,
    });
    const chemin = cheminAncestres([RACINE_A, ENFANT_A, petit], petit.parentId);
    expect(chemin.map((c) => c.nom)).toEqual(["Gros oeuvre", "Fondations"]);
  });

  it("renvoie un chemin vide pour une racine", () => {
    expect(cheminAncestres([RACINE_A], null)).toEqual([]);
  });
});

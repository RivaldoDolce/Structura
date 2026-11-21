import { describe, expect, it } from "vitest";

import {
  PROFONDEUR_MAX,
  aplatirArbre,
  construireArbre,
  erreursSaisieCategorie,
  ordreSuivantCategorie,
  peutDeplacerCategorie,
  raisonRefusDeplacement,
} from "../categories";

import type { Categorie } from "@/schemas/categorie";

/**
 * Domaine pur des categories : l'arbre se construit et se verifie sans
 * DOM ni depot. La profondeur max, l'interdiction des cycles et l'ordre
 * par parent sont des faits testables ici, pas des comportements d'ecran.
 */
function categorie(partiel: Partial<Categorie> = {}): Categorie {
  return {
    id: "c1d2e3f4-1234-4abc-8def-1234567890ab",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    parentId: null,
    profondeur: 0,
    nom: "Gros oeuvre",
    slug: "gros-oeuvre",
    description: null,
    ordre: 0,
    actif: true,
    publie: true,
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
const PETIT_A1 = categorie({
  id: "f1d2e3f4-1234-4abc-8def-1234567890ab",
  parentId: ENFANT_A1.id,
  profondeur: 2,
  nom: "Semelles",
  slug: "semelles",
  ordre: 0,
});

describe("construireArbre", () => {
  it("groupe les racines et leurs enfants, tries par ordre", () => {
    const arbre = construireArbre([RACINE_B, ENFANT_A1, RACINE_A]);
    expect(arbre.map((n) => n.categorie.id)).toEqual([RACINE_A.id, RACINE_B.id]);
    expect(arbre[0]?.enfants.map((n) => n.categorie.id)).toEqual([ENFANT_A1.id]);
  });

  it("ignore un parent inconnu : l'orpheline remonte en racine, jamais perdue", () => {
    const orpheline = categorie({
      id: "a1d2e3f4-1234-4abc-8def-1234567890ab",
      parentId: "00000000-0000-4000-8000-000000000000",
      profondeur: 1,
      nom: "Orpheline",
      slug: "orpheline",
      ordre: 9,
    });
    const arbre = construireArbre([orpheline]);
    expect(arbre.map((n) => n.categorie.id)).toEqual([orpheline.id]);
  });

  it("aplatit l'arbre en conservant la profondeur de chaque ligne", () => {
    const arbre = construireArbre([RACINE_A, ENFANT_A1, PETIT_A1]);
    expect(aplatirArbre(arbre).map((l) => l.profondeur)).toEqual([0, 1, 2]);
  });
});

describe("raisonRefusDeplacement", () => {
  const toutes = [RACINE_A, ENFANT_A1, PETIT_A1];

  it("refuse de deplacer sous soi-meme", () => {
    expect(raisonRefusDeplacement(RACINE_A, RACINE_A.id, toutes)).toMatch(/propre parente/i);
  });

  it("refuse de deplacer sous un descendant (cycle)", () => {
    expect(raisonRefusDeplacement(RACINE_A, ENFANT_A1.id, toutes)).toMatch(/cycle|descendant/i);
  });

  it(`refuse de depasser la profondeur ${PROFONDEUR_MAX}`, () => {
    expect(raisonRefusDeplacement(RACINE_B, PETIT_A1.id, [...toutes, RACINE_B])).toMatch(/limité à 3 niveaux/i);
  });

  it("refuse de deplacer sous une categorie archivee", () => {
    const archivee = categorie({
      id: "b1d2e3f4-1234-4abc-8def-1234567890ab",
      nom: "Archivee",
      slug: "archivee",
      ordre: 5,
      supprimeLe: "2026-10-01T08:00:00.000Z",
    });
    expect(raisonRefusDeplacement(RACINE_B, archivee.id, [...toutes, archivee])).toMatch(
      /archiv/i
    );
  });

  it("accepte un deplacement sain vers une racine", () => {
    expect(raisonRefusDeplacement(ENFANT_A1, null, toutes)).toBeNull();
    expect(peutDeplacerCategorie(ENFANT_A1, null, toutes)).toBe(true);
  });
});

describe("ordreSuivantCategorie", () => {
  it("propose max + 1 parmi les enfants du meme parent", () => {
    expect(ordreSuivantCategorie([RACINE_A, ENFANT_A1, RACINE_B], RACINE_A.id)).toBe(1);
    expect(ordreSuivantCategorie([RACINE_A, RACINE_B], null)).toBe(2);
    expect(ordreSuivantCategorie([], null)).toBe(0);
  });
});

describe("erreursSaisieCategorie", () => {
  it("signale un nom trop court et un slug invalide, par champ", () => {
    const erreurs = erreursSaisieCategorie({
      nom: "A",
      slug: "MAUVAIS",
      description: null,
      ordre: 0,
    });
    expect(erreurs.nom).toMatch(/nom/i);
    expect(erreurs.slug).toMatch(/adresse|slug/i);
  });

  it("rend une description blanche comme une absence", () => {
    expect(
      erreursSaisieCategorie({ nom: "Valide", slug: "valide", description: "   ", ordre: 0 })
        .description
    ).toMatch(/effacez|vide/i);
  });
});

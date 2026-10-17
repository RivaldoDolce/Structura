import { describe, expect, it } from "vitest";

import {
  ordreEstComplet,
  peutPublierSection,
  raisonRefusPublication,
  slugValide,
} from "../sections";
import type { SectionMetier } from "@/schemas/section";

/**
 * Règles métier des sections, testées sans interface.
 *
 * Ce sont des décisions de gestion, pas des détails d'écran : « cette
 * section peut-elle être publiée ? » doit répondre pareil quel que soit le
 * bouton qui a posé la question, et demain quel que soit l'appel réseau.
 */
function section(overrides: Partial<SectionMetier> = {}): SectionMetier {
  return {
    id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    code: "EBENISTERIE",
    nom: "Ébénisterie",
    slug: "ebenisterie",
    resume: "Mobilier sur mesure",
    description: "Mobilier et menuiserie.",
    ordre: 1,
    actif: true,
    publie: false,
    afficherDansNavigation: true,
    nbCategories: 3,
    nbContenus: 0,
    creeLe: "2026-09-01T08:00:00.000Z",
    misAJourLe: "2026-09-28T07:15:00.000Z",
    publieLe: null,
    supprimeLe: null,
    ...overrides,
  };
}

describe("slug de section", () => {
  it("accepte un slug d'URL simple", () => {
    expect(slugValide("ebenisterie")).toBe(true);
    expect(slugValide("ingenierie-construction")).toBe(true);
    expect(slugValide("r2")).toBe(true);
  });

  it("refuse ce qui produirait une URL cassée ou ambiguë", () => {
    const invalides = [
      "",
      "   ",
      "Ébénisterie", // accent
      "Mobilier/Chambres", // séparateur de chemin
      "mobilier chambres", // espace
      "MOBILIER", // majuscule : deux URL pour le même contenu
      "--mobilier", // tiret en tête
      "mobilier--chambres", // tiret double
      "mobilier-", // tiret en fin
      "mobilier_chambres", // tiret bas : deux conventions se battent
      "mobilier.chambres", // point : confond le segment avec une extension
      "a".repeat(121), // au-delà d'une longueur d'URL raisonnable
    ];

    for (const slug of invalides) {
      expect(slugValide(slug), `devrait refuser « ${slug} »`).toBe(false);
    }
  });

  it("refuse un slug qui n'est pas une chaîne exploitable", () => {
    expect(slugValide(undefined)).toBe(false);
    expect(slugValide(42 as unknown as string)).toBe(false);
  });
});

describe("publication d'une section", () => {
  it("publie une section complète et valide", () => {
    expect(peutPublierSection(section())).toBe(true);
  });

  it("refuse une section sans nom, sans slug valide ou sans code", () => {
    expect(peutPublierSection(section({ nom: "  " }))).toBe(false);
    expect(peutPublierSection(section({ slug: "Ébénisterie" }))).toBe(false);
    expect(peutPublierSection(section({ code: "" }))).toBe(false);
  });

  it("refuse une section archivée : elle n'a plus de statut éditorial", () => {
    // Une section archivée reste consultable, mais republier demanderait un
    // retour en arrière explicite, pas un simple basculement d'indicateur.
    expect(peutPublierSection(section({ supprimeLe: "2026-09-20T10:00:00.000Z" }))).toBe(false);
  });

  it("n'expose qu'une seule raison de refus à la fois, en clair", () => {
    expect(raisonRefusPublication(section({ slug: "" }))).toMatch(/slug/i);
    expect(raisonRefusPublication(section({ nom: "" }))).toMatch(/nom/i);
    expect(raisonRefusPublication(section())).toBeNull();
  });
});

describe("réordonnancement", () => {
  const connus = ["id-a", "id-b", "id-c"];

  it("accepte un ordre qui contient exactement les sections connues", () => {
    expect(ordreEstComplet(["id-c", "id-a", "id-b"], connus)).toBe(true);
  });

  it("refuse un ordre partiel : deux sections se retrouveraient à la même place", () => {
    expect(ordreEstComplet(["id-a"], connus)).toBe(false);
  });

  it("refuse un identifiant inconnu et un doublon", () => {
    expect(ordreEstComplet(["id-a", "id-inconnu", "id-b"], connus)).toBe(false);
    expect(ordreEstComplet(["id-a", "id-a", "id-b"], connus)).toBe(false);
  });

  it("accepte un ensemble vide seulement s'il n'y a rien à ordonner", () => {
    expect(ordreEstComplet([], [])).toBe(true);
    expect(ordreEstComplet([], connus)).toBe(false);
  });
});

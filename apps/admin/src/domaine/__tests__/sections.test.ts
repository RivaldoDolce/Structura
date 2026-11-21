import { describe, expect, it } from "vitest";

import {
  CHAMPS_SAISIE,
  codeDepuisNom,
  erreursSaisie,
  ordreEstComplet,
  ordreSuivant,
  peutPublierSection,
  raisonRefusCode,
  raisonRefusPublication,
  raisonRefusSaisie,
  slugDepuisNom,
  slugValide,
} from "../sections";
import type { SaisieSection, SectionMetier } from "@/schemas/section";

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

describe("code technique dérivé du nom", () => {
  it("produit l'identité stable attendue pour les sections historiques", () => {
    expect(codeDepuisNom("Ingénierie & construction")).toBe("INGENIERIE_CONSTRUCTION");
    expect(codeDepuisNom("Ébénisterie d'art")).toBe("EBENISTERIE_D_ART");
    expect(codeDepuisNom("Immobilier")).toBe("IMMOBILIER");
  });

  it("ne laisse jamais deux séparateurs se suivre ni finir le code", () => {
    const code = codeDepuisNom("Portes  &  fenêtres !!!");
    expect(code).toBe("PORTES_FENETRES");
    expect(code).not.toMatch(/_{2,}|_$/);
  });

  it("borne la longueur sans couper sur un séparateur", () => {
    const code = codeDepuisNom("un ".repeat(40) + "nom");
    expect(code.length).toBeLessThanOrEqual(40);
    expect(code.endsWith("_")).toBe(false);
  });

  it("rend une chaîne vide plutôt qu'un code inventé quand il n'y a rien à dériver", () => {
    expect(codeDepuisNom("   ")).toBe("");
    expect(codeDepuisNom("———")).toBe("");
  });
});

describe("slug dérivé du nom", () => {
  it("produit une adresse sans accent ni apostrophe", () => {
    expect(slugDepuisNom("Ingénierie & construction")).toBe("ingenierie-construction");
    expect(slugDepuisNom("Ébénisterie d'art")).toBe("ebenisterie-d-art");
    expect(slugDepuisNom("  Claustras  ")).toBe("claustras");
  });

  it("produit toujours un slug que la validation accepte", () => {
    for (const nom of [
      "Tables & Rangements",
      "Portes — fenêtres",
      "Padouk (rouge)",
      "123 essences",
    ]) {
      const slug = slugDepuisNom(nom);
      expect(slugValide(slug), `slug refusé : ${slug}`).toBe(true);
    }
  });

  it("rend une chaîne vide quand le nom ne contient rien d'exploitable", () => {
    expect(slugDepuisNom("!!!")).toBe("");
    expect(slugDepuisNom("")).toBe("");
  });
});

describe("ordre d'une nouvelle section", () => {
  it("se place après la dernière, quel que soit le désordre des positions", () => {
    expect(ordreSuivant([section({ ordre: 3 }), section({ ordre: 1 })])).toBe(4);
  });

  it("commence à zéro dans une liste vide", () => {
    expect(ordreSuivant([])).toBe(0);
  });
});

describe("validation d'une saisie de section", () => {
  function saisie(overrides: Partial<SaisieSection> = {}): SaisieSection {
    return {
      nom: "Menuiserie intérieure",
      slug: "menuiserie-interieure",
      resume: "Portes, claustras et habillages sur mesure.",
      description: null,
      ordre: 3,
      afficherDansNavigation: true,
      ...overrides,
    };
  }

  it("accepte une saisie complète", () => {
    expect(raisonRefusSaisie(saisie())).toBeNull();
  });

  it("refuse un nom vide, trop court ou trop long, en disant lequel", () => {
    expect(raisonRefusSaisie(saisie({ nom: "   " }))).toMatch(/nom/i);
    expect(raisonRefusSaisie(saisie({ nom: "a" }))).toMatch(/nom/i);
    expect(raisonRefusSaisie(saisie({ nom: "n".repeat(81) }))).toMatch(/nom/i);
  });

  it("refuse un slug qui ne tiendra pas dans une URL", () => {
    expect(raisonRefusSaisie(saisie({ slug: "Menuiserie Intérieure" }))).toMatch(/adresse/i);
    expect(raisonRefusSaisie(saisie({ slug: "" }))).toMatch(/adresse/i);
  });

  it("refuse un résumé qui n'est ni absent ni une phrase", () => {
    expect(raisonRefusSaisie(saisie({ resume: "   " }))).toMatch(/résumé/i);
    expect(raisonRefusSaisie(saisie({ resume: "r".repeat(201) }))).toMatch(/résumé/i);
  });

  it("accepte un résumé absent : tous les champs ne sont pas obligatoires", () => {
    expect(raisonRefusSaisie(saisie({ resume: null, description: null }))).toBeNull();
  });

  it("refuse un ordre qui n'est pas un entier positif", () => {
    expect(raisonRefusSaisie(saisie({ ordre: -1 }))).toMatch(/ordre/i);
    expect(raisonRefusSaisie(saisie({ ordre: 1.5 }))).toMatch(/ordre/i);
  });

  it("ne dit qu'une seule raison à la fois : corriger une faute doit suffire", () => {
    const raisons = new Set(
      [saisie({ nom: "" }), saisie({ slug: "x" }), saisie({ ordre: -3 })].map((candidate) =>
        raisonRefusSaisie(candidate)
      )
    );
    expect(raisons.size).toBe(3);
  });
});

describe("validation du code technique", () => {
  it("accepte un code dérivé d'un nom", () => {
    expect(raisonRefusCode(codeDepuisNom("Ingénierie & construction"))).toBeNull();
  });

  it("refuse un code vide, accentué, minuscule ou composé de séparateurs", () => {
    expect(raisonRefusCode("")).toMatch(/code/i);
    expect(raisonRefusCode("Ingenierie")).toMatch(/code/i);
    expect(raisonRefusCode("INGÉNIERIE")).toMatch(/code/i);
    expect(raisonRefusCode("_INGENIERIE")).toMatch(/code/i);
    expect(raisonRefusCode("INGENIERIE__CONSTRUCTION")).toMatch(/code/i);
  });

  it("refuse un code trop long plutôt que de le tronquer en silence", () => {
    expect(raisonRefusCode("A".repeat(41))).toMatch(/code/i);
  });
});

describe("erreurs de saisie, champ par champ", () => {
  function saisie(overrides: Partial<SaisieSection> = {}): SaisieSection {
    return {
      nom: "Menuiserie intérieure",
      slug: "menuiserie-interieure",
      resume: null,
      description: null,
      ordre: 3,
      afficherDansNavigation: true,
      ...overrides,
    };
  }

  it("attribue chaque faute à son champ, pour que l'erreur s'affiche sous le bon libellé", () => {
    const erreurs = erreursSaisie(saisie({ nom: "", slug: "PAS VALIDE", ordre: -1, resume: "  " }));

    expect(Object.keys(erreurs).sort()).toEqual(["nom", "ordre", "resume", "slug"]);
    expect(erreurs.description).toBeUndefined();
  });

  it("ne rend aucune erreur pour une saisie valide", () => {
    expect(erreursSaisie(saisie())).toEqual({});
  });

  it("conserve l'ordre des champs du formulaire quand plusieurs sont fautifs", () => {
    const erreurs = erreursSaisie(saisie({ slug: "", nom: "" }));
    expect(Object.keys(erreurs)).toEqual([...CHAMPS_SAISIE].filter((champ) => champ in erreurs));
  });

  it("est la source unique du motif unique : les deux ne peuvent pas diverger", () => {
    const fautive = saisie({ nom: "a" });
    expect(raisonRefusSaisie(fautive)).toBe(erreursSaisie(fautive).nom);
  });
});

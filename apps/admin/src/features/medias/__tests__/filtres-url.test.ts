import { describe, expect, it } from "vitest";

import { FILTRES_VIDES } from "@/schemas/media";

import { ecrireFiltres, lireFiltres, filtresActifs } from "../filtres-url";

/**
 * Filtres de la grille, portés par l'URL.
 *
 * Une URL est une entrée hostile : elle se colle, se recopie, se modifie à la
 * main. Une clé inconnue, une valeur falsifiée ou une chaîne de mille
 * caractères ne doivent jamais empêcher la page de s'ouvrir — au pire, le filtre
 * est ignoré. C'est pourquoi la lecture est une fonction totale, testée comme
 * telle, et pourquoi l'écriture n'émet jamais de champ inutile.
 */
describe("lireFiltres", () => {
  it("lit les quatre filtres d'une URL complète", () => {
    expect(lireFiltres("?q=padouk&nature=image&dossier=essences&archives=1")).toEqual({
      recherche: "padouk",
      nature: "image",
      dossier: "essences",
      archives: true,
    });
  });

  it("rend les filtres vides pour une requête absente ou vide", () => {
    expect(lireFiltres("")).toEqual(FILTRES_VIDES);
    expect(lireFiltres("?")).toEqual(FILTRES_VIDES);
  });

  it("ignore une clé inconnue au lieu de la laisser passer", () => {
    expect(lireFiltres("?tri=prix")).toEqual(FILTRES_VIDES);
  });

  it("ignore une valeur falsifiée, clé par clé", () => {
    expect(lireFiltres("?nature=video&dossier=Atelier&archives=oui&q=ok")).toEqual({
      ...FILTRES_VIDES,
      recherche: "ok",
    });
  });

  it("coupe une recherche démesurée au lieu d'encombrer l'écran", () => {
    const lu = lireFiltres(`?q=${"a".repeat(400)}`);
    expect(lu.recherche).toHaveLength(120);
  });

  it("traite les archives comme un interrupteur, jamais comme une chaîne", () => {
    expect(lireFiltres("?archives=1").archives).toBe(true);
    expect(lireFiltres("?archives=true").archives).toBe(true);
    expect(lireFiltres("?archives=0").archives).toBe(false);
    expect(lireFiltres("?archives=").archives).toBe(false);
  });

  it("retient la première valeur quand la même clé est répétée", () => {
    // Comportement de `URLSearchParams.get`, documenté plutôt que contourné :
    // une clé répétée n'arrive jamais d'une adresse écrite par l'écran.
    expect(lireFiltres("?nature=document&nature=image").nature).toBe("document");
  });
});

describe("ecrireFiltres", () => {
  it("n'émet que les filtres posés : une adresse propre se copie telle quelle", () => {
    expect(ecrireFiltres(FILTRES_VIDES)).toBe("");
    expect(ecrireFiltres({ recherche: "padouk", nature: null, dossier: null, archives: false })).toBe(
      "?q=padouk"
    );
    expect(
      ecrireFiltres({ recherche: "", nature: "document", dossier: "chantiers", archives: true })
    ).toBe("?nature=document&dossier=chantiers&archives=1");
  });

  it("effectue l'aller-retour avec la lecture, pour toute combinaison posée", () => {
    const filtres = {
      recherche: "coulage dalle",
      nature: "image" as const,
      dossier: "chantiers",
      archives: true,
    };

    expect(lireFiltres(ecrireFiltres(filtres))).toEqual(filtres);
  });

  it("échappe les caractères qui casseraient l'adresse", () => {
    const ecrit = ecrireFiltres({ ...FILTRES_VIDES, recherche: "a&b=c ?d" });
    expect(ecrit).toContain("%26");
    expect(lireFiltres(ecrit).recherche).toBe("a&b=c ?d");
  });
});

describe("filtresActifs", () => {
  it("ne compte que ce qui restreint réellement la grille", () => {
    expect(filtresActifs(FILTRES_VIDES)).toBe(false);
    expect(filtresActifs({ ...FILTRES_VIDES, recherche: " " })).toBe(false);
    expect(filtresActifs({ ...FILTRES_VIDES, recherche: "a" })).toBe(true);
    expect(filtresActifs({ ...FILTRES_VIDES, nature: "image" })).toBe(true);
    expect(filtresActifs({ ...FILTRES_VIDES, dossier: "atelier" })).toBe(true);
    expect(filtresActifs({ ...FILTRES_VIDES, archives: true })).toBe(true);
  });
});
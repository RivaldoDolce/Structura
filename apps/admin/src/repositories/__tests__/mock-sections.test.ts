import { describe, expect, it } from "vitest";

import { MockAdminRepository } from "../mock-admin-repository";
import { peutPublierSection } from "@/domaine/sections";

/**
 * Le dépôt simule ce que fera l'API. Il ne se contente pas de rendre des
 * données : il **valide ses entrées** et **refuse**, parce qu'un mock qui
 * accepte tout laisse passer des écrans qui ne fonctionneront qu'en Phase 6.
 */
function depot() {
  return new MockAdminRepository();
}

describe("lecture des sections", () => {
  it("les rend triées par ordre d'affichage", async () => {
    const sections = await depot().listSections();
    const ordres = sections.map((section) => section.ordre);
    expect(ordres).toEqual([...ordres].sort((a, b) => a - b));
  });

  it("renvoie des copies : un écran qui muterait la valeur ne corrompt pas la source", async () => {
    const repository = depot();
    const premiere = await repository.listSections();

    premiere[0]!.nom = "Nom trafiqué";
    premiere.push(ligneFausse());

    const seconde = await repository.listSections();
    expect(seconde[0]!.nom).not.toBe("Nom trafiqué");
    expect(seconde).toHaveLength(premiere.length - 1);
  });
});

describe("publication d'une section", () => {
  it("publie une section valide et horodate la publication", async () => {
    const repository = depot();
    const cible = (await repository.listSections()).find((s) => s.slug === "ebenisterie");
    expect(peutPublierSection(cible!)).toBe(true);

    const publiee = await repository.publishSection(cible!.id);
    expect(publiee.publie).toBe(true);
    expect(publiee.publieLe).not.toBeNull();
  });

  it("dépublie une section publiée", async () => {
    const repository = depot();
    const cible = (await repository.listSections()).find((s) => s.slug === "ingenierie");

    const depubliee = await repository.unpublishSection(cible!.id);
    expect(depubliee.publie).toBe(false);
    expect(depubliee.publieLe).toBeNull();
  });

  it("refuse une section qui n'existe pas, par son identifiant", async () => {
    await expect(
      depot().publishSection("8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6fff")
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuse un identifiant mal formé avant même d'interroger la source", async () => {
    await expect(depot().publishSection("pas-un-uuid")).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("refuse de publier une section archivée", async () => {
    const repository = depot();
    const [archivee] = await repository.listSections();
    await repository.archiveSection(archivee!.id);

    await expect(repository.publishSection(archivee!.id)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("refuse de dépublier ce qui ne l'est pas : l'état demandé ne serait qu'un mensonge", async () => {
    const repository = depot();
    const brouillon = (await repository.listSections()).find((s) => s.slug === "immobilier");

    await expect(repository.unpublishSection(brouillon!.id)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
});

describe("activation d'une section", () => {
  it("désactive puis réactive une section", async () => {
    const repository = depot();
    const cible = (await repository.listSections())[0]!;

    const desactivee = await repository.setSectionActive(cible.id, false);
    expect(desactivee.actif).toBe(false);

    const reactivee = await repository.setSectionActive(cible.id, true);
    expect(reactivee.actif).toBe(true);
  });
});

describe("réordonnancement des sections", () => {
  it("applique un ordre complet", async () => {
    const repository = depot();
    const avant = await repository.listSections();
    const cible = [...avant].reverse().map((section) => section.id);

    const apres = await repository.reorderSections(cible);

    expect(apres.map((section) => section.id)).toEqual(cible);
    expect(apres.map((section) => section.ordre)).toEqual([1, 2, 3]);
  });

  it("refuse un ordre partiel : deux sections se retrouveraient à la même place", async () => {
    const repository = depot();
    const avant = await repository.listSections();

    await expect(repository.reorderSections([avant[0]!.id])).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("refuse un ordre qui contient un doublon", async () => {
    const repository = depot();
    const [a, b, c] = await repository.listSections();

    await expect(repository.reorderSections([a!.id, a!.id, b!.id, c!.id])).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });
});

/** Ligne bidon : sert à prouver que la copie défensive fonctionne. */
function ligneFausse() {
  return {
    id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6fff",
    code: "FAUX",
    nom: "Faux",
    slug: "faux",
    resume: null,
    description: null,
    ordre: 99,
    actif: true,
    publie: false,
    afficherDansNavigation: false,
    nbCategories: 0,
    nbContenus: 0,
    creeLe: "2026-08-14T09:00:00.000Z",
    misAJourLe: "2026-08-14T09:00:00.000Z",
    publieLe: null,
    supprimeLe: null,
  };
}

import { describe, expect, it } from "vitest";

import { MockAdminRepository } from "../mock-admin-repository";
import { codeDepuisNom, ordreSuivant, peutPublierSection } from "@/domaine/sections";
import { ErreurRepository } from "../erreur-repository";

import type { SaisieCreationSection, SaisieSection, SectionMetier } from "@/schemas/section";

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
describe("création d'une section", () => {
  it("crée un brouillon, jamais une section publiée", async () => {
    const repository = depot();
    const creee = await repository.createSection(saisieCreation({ nom: "Menuiserie intérieure" }));

    expect(creee.publie).toBe(false);
    expect(creee.publieLe).toBeNull();
    expect(creee.actif).toBe(true);
    expect(creee.nbCategories).toBe(0);
    expect(creee.nbContenus).toBe(0);
  });

  it("donne au nouveau venu sa place après la dernière section", async () => {
    const repository = depot();
    const avant = await repository.listSections();
    const creee = await repository.createSection(
      saisieCreation({ nom: "Menuiserie intérieure", ordre: ordreSuivant(avant) })
    );

    const apres = await repository.listSections();
    expect(apres).toHaveLength(avant.length + 1);
    expect(apres.at(-1)!.id).toBe(creee.id);
  });

  it("refuse un code technique déjà pris, en nommant la section qui le porte", async () => {
    const repository = depot();
    const existante = (await repository.listSections())[0]!;

    await expect(
      repository.createSection(saisieCreation({ code: existante.code }))
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: expect.stringContaining(existante.nom) as unknown as string,
    });
  });

  it("refuse une adresse déjà prise, en nommant la section qui la porte", async () => {
    const repository = depot();
    const existante = (await repository.listSections())[0]!;

    await expect(
      repository.createSection(saisieCreation({ slug: existante.slug }))
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: expect.stringContaining(existante.nom) as unknown as string,
    });
  });

  it("refuse une position déjà occupée : deux sections au même rang ne se départagent pas", async () => {
    const repository = depot();
    const existante = (await repository.listSections())[0]!;

    await expect(
      repository.createSection(saisieCreation({ ordre: existante.ordre }))
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("refuse une saisie invalide avant d'écrire quoi que ce soit", async () => {
    const repository = depot();
    const avant = await repository.listSections();

    await expect(
      repository.createSection(saisieCreation({ slug: "Menuiserie Intérieure" }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    expect(await repository.listSections()).toHaveLength(avant.length);
  });

  it("refuse un code qui n'a pas la forme attendue, même si personne ne le porte", async () => {
    const repository = depot();

    await expect(
      repository.createSection(saisieCreation({ code: "menuiserie" }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("horodate la création et la modification avec la même date", async () => {
    const creee = await depot().createSection(saisieCreation({ nom: "Claustras" }));
    expect(creee.creeLe).toBe(creee.misAJourLe);
    expect(creee.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });

  it("accepte deux créations successives sans rendre le même identifiant", async () => {
    const repository = depot();
    const premiere = await repository.createSection(
      saisieCreation({ nom: "Claustras", slug: "claustras", ordre: 90 })
    );
    const seconde = await repository.createSection(
      saisieCreation({
        nom: "Habillages",
        slug: "habillages",
        code: codeDepuisNom("Habillages"),
        ordre: 91,
      })
    );
    expect(seconde.id).not.toBe(premiere.id);
  });
});

describe("modification d'une section", () => {
  it("enregistre les champs éditables et avance la date de modification", async () => {
    const repository = depot();
    const avant = (await repository.listSections())[0]!;

    const apres = await repository.updateSection(avant.id, {
      nom: "Ingénierie, travaux et construction",
      slug: avant.slug,
      resume: "Conception et exécution d'ouvrages.",
      description: "Un texte plus long.",
      ordre: avant.ordre,
      afficherDansNavigation: avant.afficherDansNavigation,
    });

    expect(apres.nom).toBe("Ingénierie, travaux et construction");
    expect(apres.resume).toBe("Conception et exécution d'ouvrages.");
    expect(Date.parse(apres.misAJourLe)).toBeGreaterThanOrEqual(Date.parse(avant.misAJourLe));
  });

  it("ne touche ni au code, ni au statut de publication, ni aux compteurs", async () => {
    const repository = depot();
    const avant = (await repository.listSections())[0]!;

    const apres = await repository.updateSection(avant.id, saisieModification(avant));

    expect(apres.code).toBe(avant.code);
    expect(apres.publie).toBe(avant.publie);
    expect(apres.nbContenus).toBe(avant.nbContenus);
    expect(apres.creeLe).toBe(avant.creeLe);
  });

  it("accepte de garder sa propre adresse : s'enregistrer n'est pas se dupliquer", async () => {
    const repository = depot();
    const avant = (await repository.listSections())[0]!;

    await expect(
      repository.updateSection(avant.id, saisieModification(avant))
    ).resolves.toBeDefined();
  });

  it("refuse l'adresse d'une autre section, en nommant celle qui la porte", async () => {
    const repository = depot();
    const [premiere, seconde] = await repository.listSections();

    await expect(
      repository.updateSection(premiere!.id, saisieModification(premiere!, { slug: seconde!.slug }))
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: expect.stringContaining(seconde!.nom) as unknown as string,
    });
  });

  it("refuse une section inconnue sans écrire, et distingue un identifiant mal formé", async () => {
    const repository = depot();

    await expect(
      repository.updateSection("8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6fff", saisieModification())
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(repository.updateSection("section-1", saisieModification())).rejects.toMatchObject(
      {
        code: "VALIDATION_ERROR",
      }
    );
  });

  it("refuse de modifier une section archivée : elle n'est plus un objet éditorial", async () => {
    const repository = depot();
    const cible = (await repository.listSections())[0]!;
    await repository.archiveSection(cible.id);

    await expect(
      repository.updateSection(cible.id, saisieModification(cible))
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("refuse une saisie invalide et laisse la section telle quelle", async () => {
    const repository = depot();
    const avant = (await repository.listSections())[0]!;

    await expect(
      repository.updateSection(avant.id, saisieModification(avant, { nom: "a" }))
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    const relue = (await repository.listSections()).find((section) => section.id === avant.id);
    expect(relue!.nom).toBe(avant.nom);
  });

  it("ne rend jamais une erreur qui ne soit pas du catalogue du transport", async () => {
    const repository = depot();
    await expect(repository.updateSection("inconnu", saisieModification())).rejects.toBeInstanceOf(
      ErreurRepository
    );
  });
});

/** Saisie de création valide, ajustable champ par champ. */
function saisieCreation(overrides: Partial<SaisieCreationSection> = {}): SaisieCreationSection {
  const nom = overrides.nom ?? "Menuiserie intérieure";
  return {
    nom,
    code: overrides.code ?? codeDepuisNom(nom),
    slug: overrides.slug ?? "menuiserie-interieure",
    resume: overrides.resume ?? null,
    description: overrides.description ?? null,
    ordre: overrides.ordre ?? 50,
    afficherDansNavigation: overrides.afficherDansNavigation ?? true,
  };
}

/** Saisie de modification dérivée d'une section existante, ajustable. */
function saisieModification(
  source?: SectionMetier,
  overrides: Partial<SaisieSection> = {}
): SaisieSection {
  return {
    nom: source?.nom ?? "Section modifiée",
    slug: source?.slug ?? "section-modifiee",
    resume: source?.resume ?? null,
    description: source?.description ?? null,
    ordre: source?.ordre ?? 50,
    afficherDansNavigation: source?.afficherDansNavigation ?? true,
    ...overrides,
  };
}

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

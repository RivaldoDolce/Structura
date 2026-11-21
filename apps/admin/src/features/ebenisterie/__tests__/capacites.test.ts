import { describe, expect, it } from "vitest";

import type { RoleKey } from "@contracts/roles";

import { capacitesEbenisterie, actionsLignePossibles, auMoinsUneAction } from "../capacites";

import type { CapacitesEbenisterie } from "../capacites";

describe("capacitesEbenisterie", () => {
  it("donne aucun droit à CLIENT", () => {
    const c = capacitesEbenisterie("CLIENT");
    expect(c.lire).toBe(false);
    expect(c.creer).toBe(false);
    expect(c.modifier).toBe(false);
    expect(c.publier).toBe(false);
    expect(c.archiver).toBe(false);
    expect(c.lireMedias).toBe(false);
  });

  it("donne seulement la lecture à CHEF_DE_PROJET", () => {
    const c = capacitesEbenisterie("CHEF_DE_PROJET");
    expect(c.lire).toBe(true);
    expect(c.creer).toBe(false);
    expect(c.modifier).toBe(false);
    expect(c.publier).toBe(false);
    expect(c.archiver).toBe(false);
    expect(c.lireMedias).toBe(true);
  });

  it("donne tous les droits à ADMIN et SUPER_ADMIN", () => {
    for (const role of ["ADMIN", "SUPER_ADMIN"] as RoleKey[]) {
      const c = capacitesEbenisterie(role);
      expect(c.lire).toBe(true);
      expect(c.creer).toBe(true);
      expect(c.modifier).toBe(true);
      expect(c.publier).toBe(true);
      expect(c.archiver).toBe(true);
      expect(c.lireMedias).toBe(true);
    }
  });
});

describe("auMoinsUneAction", () => {
  it("est vrai dès qu'un geste d'écriture est possible", () => {
    const base: CapacitesEbenisterie = {
      lire: true,
      creer: false,
      modifier: false,
      publier: false,
      archiver: false,
      lireMedias: true,
    };
    expect(auMoinsUneAction(base)).toBe(false);

    expect(auMoinsUneAction({ ...base, creer: true })).toBe(true);
    expect(auMoinsUneAction({ ...base, modifier: true })).toBe(true);
    expect(auMoinsUneAction({ ...base, publier: true })).toBe(true);
    expect(auMoinsUneAction({ ...base, archiver: true })).toBe(true);
  });
});

describe("actionsLignePossibles", () => {
  it("est vrai pour modifier, publier ou archiver, mais pas pour créer seul", () => {
    const base: CapacitesEbenisterie = {
      lire: true,
      creer: false,
      modifier: false,
      publier: false,
      archiver: false,
      lireMedias: true,
    };
    expect(actionsLignePossibles(base)).toBe(false);

    expect(actionsLignePossibles({ ...base, creer: true })).toBe(false);
    expect(actionsLignePossibles({ ...base, modifier: true })).toBe(true);
    expect(actionsLignePossibles({ ...base, publier: true })).toBe(true);
    expect(actionsLignePossibles({ ...base, archiver: true })).toBe(true);
  });
});
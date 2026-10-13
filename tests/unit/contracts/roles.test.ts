import { describe, expect, it } from "vitest";

import { ROLE_HIERARCHY, ROLES, hasMinimumRole } from "../../../packages/contracts/roles";
import type { RoleKey } from "../../../packages/contracts/roles";

/**
 * Contrat partagé : les quatre rôles de Structura sont la base du RBAC
 * (cahier §28, décision K). Ils vivent dans `packages/contracts` pour être
 * lus par le site Next et par l'application admin sans double définition.
 */
describe("contrats — rôles", () => {
  it("expose exactement les quatre rôles métier", () => {
    expect(Object.keys(ROLES).sort()).toEqual(["ADMIN", "CHEF_DE_PROJET", "CLIENT", "SUPER_ADMIN"]);
  });

  it("donne à chaque rôle un libellé et une description exploitables en interface", () => {
    for (const [cle, role] of Object.entries(ROLES)) {
      expect(role.label.length, `libellé du rôle ${cle}`).toBeGreaterThan(0);
      expect(role.description.length, `description du rôle ${cle}`).toBeGreaterThan(0);
    }
  });

  it("ordonne la hiérarchie du moins au plus privilégié", () => {
    expect(ROLE_HIERARCHY.CLIENT).toBeLessThan(ROLE_HIERARCHY.CHEF_DE_PROJET);
    expect(ROLE_HIERARCHY.CHEF_DE_PROJET).toBeLessThan(ROLE_HIERARCHY.ADMIN);
    expect(ROLE_HIERARCHY.ADMIN).toBeLessThan(ROLE_HIERARCHY.SUPER_ADMIN);
  });

  it("compare les rôles par niveau minimum", () => {
    expect(hasMinimumRole("ADMIN", "CHEF_DE_PROJET")).toBe(true);
    expect(hasMinimumRole("CHEF_DE_PROJET", "ADMIN")).toBe(false);
    expect(hasMinimumRole("SUPER_ADMIN", "SUPER_ADMIN")).toBe(true);
    expect(hasMinimumRole("CLIENT", "CHEF_DE_PROJET")).toBe(false);
  });

  it("dérive RoleKey des clés déclarées, pas d'une union recopiée", () => {
    const recu: RoleKey[] = Object.keys(ROLES) as RoleKey[];
    expect(recu).toHaveLength(4);
  });
});

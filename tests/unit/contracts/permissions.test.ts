import { describe, expect, it } from "vitest";

import {
  MATRICE_PERMISSIONS,
  PERMISSIONS,
  permissionsDu,
  peut,
} from "../../../packages/contracts/permissions";
import type { Permission } from "../../../packages/contracts/permissions";
import type { RoleKey } from "../../../packages/contracts/roles";

/**
 * Matrice rôle × permission (cahier §28.1 et §28.2).
 *
 * Elle sert aux deux endroits où elle doit être identique : le filtrage
 * ergonomique de l'interface admin et, en Phase 6, la vérification serveur.
 * Une permission inconnue échoue toujours — fail closed.
 */
describe("contrats — permissions", () => {
  it("nomme chaque permission ressource.action en minuscules", () => {
    expect(PERMISSIONS.length).toBeGreaterThan(0);
    for (const permission of PERMISSIONS) {
      expect(permission).toMatch(/^[a-z][a-zA-Z]*\.[a-z][a-zA-Z]*$/);
    }
  });

  it("ne contient aucun doublon", () => {
    expect(new Set(PERMISSIONS).size).toBe(PERMISSIONS.length);
  });

  it("interdit toute permission au rôle CLIENT", () => {
    expect(permissionsDu("CLIENT")).toEqual([]);
    expect(peut("CLIENT", "dashboard.read")).toBe(false);
  });

  it("donne à SUPER_ADMIN l'intégralité du catalogue", () => {
    expect(new Set(permissionsDu("SUPER_ADMIN"))).toEqual(new Set(PERMISSIONS));
  });

  it("réserve la gestion des rôles au seul SUPER_ADMIN", () => {
    expect(peut("SUPER_ADMIN", "users.manageRoles")).toBe(true);
    expect(peut("ADMIN", "users.manageRoles")).toBe(false);
    expect(peut("CHEF_DE_PROJET", "users.manageRoles")).toBe(false);
  });

  it("donne à ADMIN toutes les permissions sauf la gestion des rôles", () => {
    const attendues = PERMISSIONS.filter((p) => p !== "users.manageRoles");
    expect(new Set(permissionsDu("ADMIN"))).toEqual(new Set(attendues));
  });

  it("limite CHEF_DE_PROJET à son périmètre opérationnel", () => {
    const accordees: Permission[] = [
      "categories.read",
      "chantiers.read",
      "chantiers.update",
      "content.read",
      "dashboard.read",
      "devis.read",
      "ebenisterie.read",
      "immobilier.read",
      "leads.read",
      "leads.update",
      "media.read",
      "plans.read",
      "portfolio.read",
      "sections.read",
      "taches.create",
      "taches.read",
      "taches.update",
    ];
    expect(new Set(permissionsDu("CHEF_DE_PROJET"))).toEqual(new Set(accordees));

    expect(peut("CHEF_DE_PROJET", "leads.update")).toBe(true);
    expect(peut("CHEF_DE_PROJET", "media.read")).toBe(true);
    expect(peut("CHEF_DE_PROJET", "portfolio.read")).toBe(true);
    // Lecture seule sur la structure, aucune publication.
    expect(peut("CHEF_DE_PROJET", "content.publish")).toBe(false);
    expect(peut("CHEF_DE_PROJET", "portfolio.create")).toBe(false);
    expect(peut("CHEF_DE_PROJET", "portfolio.update")).toBe(false);
    expect(peut("CHEF_DE_PROJET", "portfolio.publish")).toBe(false);
    expect(peut("CHEF_DE_PROJET", "portfolio.archive")).toBe(false);
    // Journal d'audit et rôles : réservés à l'administration.
    expect(peut("CHEF_DE_PROJET", "audit.read")).toBe(false);
    expect(peut("CHEF_DE_PROJET", "users.read")).toBe(false);
    expect(peut("CHEF_DE_PROJET", "leads.assign")).toBe(false);
    expect(peut("CHEF_DE_PROJET", "sections.publish")).toBe(false);
    expect(peut("CHEF_DE_PROJET", "media.delete")).toBe(false);
    expect(peut("CHEF_DE_PROJET", "settings.update")).toBe(false);
    // Le chef de projet agit sur le chantier, pas sur sa comptabilité.
    expect(peut("CHEF_DE_PROJET", "chantiers.finance")).toBe(false);
    expect(peut("ADMIN", "chantiers.finance")).toBe(true);
  });

  it("réserve la publication du portfolio à l'administration", () => {
    expect(peut("ADMIN", "portfolio.publish")).toBe(true);
    expect(peut("SUPER_ADMIN", "portfolio.archive")).toBe(true);
    expect(peut("CLIENT", "portfolio.read")).toBe(false);
  });

  it("agrège les permissions des rôles inférieurs pour SUPER_ADMIN", () => {
    for (const permission of permissionsDu("ADMIN")) {
      expect(peut("SUPER_ADMIN", permission)).toBe(true);
    }
    for (const permission of permissionsDu("CHEF_DE_PROJET")) {
      expect(peut("SUPER_ADMIN", permission)).toBe(true);
    }
  });

  it("échoue sur toute permission inconnue, même bien formée", () => {
    const inconnue = "sections.supprimer" as Permission;
    expect(peut("SUPER_ADMIN", inconnue)).toBe(false);
    expect(peut("ADMIN", "" as Permission)).toBe(false);
  });

  it("ne déclare que des permissions réellement couvertes par la matrice", () => {
    for (const role of Object.keys(MATRICE_PERMISSIONS) as RoleKey[]) {
      for (const permission of permissionsDu(role)) {
        expect(PERMISSIONS).toContain(permission);
      }
    }
  });
});

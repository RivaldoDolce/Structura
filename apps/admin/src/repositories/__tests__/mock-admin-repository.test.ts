import { describe, expect, it } from "vitest";

import { permissionsDu } from "@contracts/permissions";
import type { RoleKey } from "@contracts/roles";

import { MockAdminRepository } from "@/repositories/mock-admin-repository";

/**
 * Le repository est la seule porte d'entrée des données de l'admin : ni écran,
 * ni hook ne doit lire une fixture. Le mock sert aux tests et à la démonstration
 * ; en Phase 6 il sera remplacé par une implémentation HTTP derrière le même
 * contrat, sans toucher aux écrans.
 */
describe("MockAdminRepository", () => {
  it("dérive les permissions du rôle, sans en inventer", async () => {
    const roles: RoleKey[] = ["CLIENT", "CHEF_DE_PROJET", "ADMIN", "SUPER_ADMIN"];

    for (const role of roles) {
      const repository = new MockAdminRepository({ role });
      const session = await repository.getSession();

      expect(session.utilisateur.role).toBe(role);
      expect(session.permissions).toEqual([...permissionsDu(role)]);
    }
  });

  it("produit un tableau de bord qui passe sa propre validation", async () => {
    const repository = new MockAdminRepository();
    const dashboard = await repository.getDashboard();

    expect(dashboard.compteurs.leadsNouveaux).toBeGreaterThanOrEqual(0);
    expect(dashboard.activite.length).toBeGreaterThan(0);
    expect(dashboard.aTraiter.length).toBeGreaterThan(0);
  });

  it("n'expose qu'une copie : un écran ne peut pas corrompre la source", async () => {
    const repository = new MockAdminRepository();

    const premier = await repository.getDashboard();
    premier.compteurs.leadsNouveaux = 999;
    premier.aTraiter.pop();

    const second = await repository.getDashboard();
    expect(second.compteurs.leadsNouveaux).not.toBe(999);
    expect(second.aTraiter.length).toBe(premier.aTraiter.length + 1);
  });

  it("délivre une nouvelle session à chaque appel", async () => {
    const repository = new MockAdminRepository();
    const premiere = await repository.getSession();
    const seconde = await repository.getSession();

    expect(seconde).not.toBe(premiere);
    expect(seconde.utilisateur).not.toBe(premiere.utilisateur);
    expect(seconde.utilisateur.id).toBe(premiere.utilisateur.id);
  });

  it("respecte la latence déclarée pour rendre les états de chargement observables", async () => {
    const repository = new MockAdminRepository({ latenceMs: 40 });

    const debut = performance.now();
    await repository.getDashboard();
    expect(performance.now() - debut).toBeGreaterThanOrEqual(35);
  });
});

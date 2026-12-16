import { describe, expect, it } from "vitest";

import {
  BACKEND_PERMISSIONS,
  can,
  isBackendRole,
  isInternalRole,
  permissionsFor,
} from "../permissions";

describe("matrice d'autorisation backend", () => {
  it("accorde toutes les permissions au proprietaire", () => {
    expect(permissionsFor("SUPER_ADMIN")).toEqual([...BACKEND_PERMISSIONS]);
  });

  it("refuse les donnees commerciales a l'administrateur technique", () => {
    expect(can("ADMIN", "quotes.read")).toBe(false);
    expect(can("ADMIN", "quotes.update")).toBe(false);
    expect(can("ADMIN", "finance.read")).toBe(false);
    expect(can("ADMIN", "projects.read.all")).toBe(false);
    expect(can("ADMIN", "users.read")).toBe(false);
    expect(can("ADMIN", "maintenance.manage")).toBe(true);
    expect(can("ADMIN", "technical.logs.read")).toBe(true);
  });

  it("limite le chef de projet a ses chantiers", () => {
    expect(can("CHEF_DE_PROJET", "projects.read.assigned")).toBe(true);
    expect(can("CHEF_DE_PROJET", "projects.read.all")).toBe(false);
    expect(can("CHEF_DE_PROJET", "projects.update")).toBe(false);
    expect(can("CHEF_DE_PROJET", "projects.progress.update")).toBe(true);
    // La gestion des taches de son chantier est le coeur du role.
    expect(can("CHEF_DE_PROJET", "projects.tasks.manage")).toBe(true);
  });

  it("interdit au chef de projet les devis, les finances et l'attribution", () => {
    expect(can("CHEF_DE_PROJET", "quotes.read")).toBe(false);
    expect(can("CHEF_DE_PROJET", "finance.read")).toBe(false);
    expect(can("CHEF_DE_PROJET", "projects.assign")).toBe(false);
    expect(can("CHEF_DE_PROJET", "projects.create")).toBe(false);
    expect(can("CHEF_DE_PROJET", "audit.read")).toBe(false);
  });

  it("n'accorde aucune permission interne au client", () => {
    expect(permissionsFor("CLIENT")).toEqual([]);
    expect(isInternalRole("CLIENT")).toBe(false);
    expect(isInternalRole("CHEF_DE_PROJET")).toBe(true);
  });

  it("refuse toute permission inconnue, meme au proprietaire", () => {
    expect(can("SUPER_ADMIN", "projects.delete")).toBe(false);
    expect(can("SUPER_ADMIN", "")).toBe(false);
  });

  it("refuse tout role inconnu", () => {
    expect(can("ROOT", "projects.read.all")).toBe(false);
    expect(isBackendRole("ROOT")).toBe(false);
    expect(isBackendRole("SUPER_ADMIN")).toBe(true);
  });

  it("ne declare aucune permission en double", () => {
    expect(new Set(BACKEND_PERMISSIONS).size).toBe(BACKEND_PERMISSIONS.length);
  });
});

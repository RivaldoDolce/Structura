import { describe, expect, it } from "vitest";

import { UTILISATEURS_DEMO } from "@/fixtures/utilisateurs";
import { PAIR_SUPER_ADMIN, UTILISATEUR_DEMO } from "@/fixtures/session";

import { capacitesUtilisateurs } from "../capacites";

import type { UtilisateurGestion } from "@/schemas/utilisateurs";

function parRole(role: string): UtilisateurGestion {
  const trouve = UTILISATEURS_DEMO.find(
    (utilisateur) => utilisateur.role === role && utilisateur.id !== UTILISATEUR_DEMO.id
  );
  if (!trouve) {
    throw new Error(`Fixture ${role} absente.`);
  }
  return trouve;
}

const claude = parRole("ADMIN");
const sylvia = UTILISATEURS_DEMO.find((utilisateur) => utilisateur.nom === "Ewane")!;
const georges = UTILISATEURS_DEMO.find((utilisateur) => utilisateur.statut === "REVOQUE")!;

describe("capacitesUtilisateurs", () => {
  it("ne donne aucun geste à un client", () => {
    const capacites = capacitesUtilisateurs({
      id: "b1c2d3e4-5555-4a5b-8c9d-000000000005",
      role: "CLIENT",
    });

    expect(capacites.lire).toBe(false);
    expect(capacites.modifier).toBe(false);
    expect(capacites.gererRoles).toBe(false);
    expect(capacites.rolesAttribuables).toEqual([]);
  });

  it("donne à un administrateur la lecture, l'identité et l'accès", () => {
    const capacites = capacitesUtilisateurs({ id: UTILISATEUR_DEMO.id, role: "ADMIN" });

    expect(capacites.lire).toBe(true);
    expect(capacites.modifier).toBe(true);
    expect(capacites.gererRoles).toBe(false);
    expect(capacites.rolesAttribuables).toEqual([]);
  });

  it("borne un administrateur à ses inférieurs et à sa propre identité", () => {
    const acteur = { id: UTILISATEUR_DEMO.id, role: "ADMIN" as const };
    const capacites = capacitesUtilisateurs(acteur);

    expect(capacites.peutModifierIdentite(sylvia)).toBe(true);
    expect(capacites.peutModifierIdentite(claude)).toBe(false);
    expect(capacites.peutModifierIdentite(UTILISATEURS_DEMO[0]!)).toBe(true);
    expect(capacites.peutRevoquer(sylvia)).toBe(true);
    expect(capacites.peutRevoquer(UTILISATEURS_DEMO[0]!)).toBe(false);
    expect(capacites.peutChangerRole(sylvia)).toBe(false);
  });

  it("donne au super administrateur les rôles strictement inférieurs", () => {
    const acteur = { id: UTILISATEUR_DEMO.id, role: "SUPER_ADMIN" as const };
    const capacites = capacitesUtilisateurs(acteur);

    expect(capacites.gererRoles).toBe(true);
    expect(capacites.rolesAttribuables).toEqual([
      "CLIENT",
      "CHEF_DE_PROJET",
      "ADMIN",
    ]);
    expect(capacites.peutChangerRole(claude)).toBe(true);
    // Un second sommet (jamais dans l'annuaire, toujours dans la règle) : même
    // rang, donc aucune prise.
    expect(capacites.peutChangerRole(PAIR_SUPER_ADMIN)).toBe(false);
    expect(capacites.peutChangerRole(UTILISATEURS_DEMO[0]!)).toBe(false);
  });

  it("n'accorde le changement de rôle ni sur un révoqué ni sur soi-même", () => {
    const capacites = capacitesUtilisateurs({
      id: UTILISATEUR_DEMO.id,
      role: "SUPER_ADMIN",
    });

    expect(capacites.peutChangerRole(georges)).toBe(false);
    expect(capacites.peutReactiver(georges)).toBe(true);
    expect(capacites.peutRevoquer(georges)).toBe(false);
  });
});

import { describe, expect, it } from "vitest";

import { permissionsDu } from "@contracts/permissions";

import { MockAdminRepository } from "@/repositories/mock-admin-repository";
import { UTILISATEUR_DEMO, sessionPourRole } from "@/fixtures/session";
import { UTILISATEURS_DEMO } from "@/fixtures/utilisateurs";

/**
 * Le compte courant est la vitrine des droits.
 *
 * Ouvrir le back-office doit montrer **toutes** les actions possibles : c'est
 * ce que regarde l'exploitant pour savoir ce que la plateforme sait faire. La
 * session de démonstration est donc Samuel Talla, `SUPER_ADMIN` — et il est le
 * seul au sommet, sans quoi l'annuaire enseignerait qu'une promotion au sommet
 * se fait par l'interface, ce que la règle interdit (`rolesAttribuables` exclut
 * `SUPER_ADMIN`).
 *
 * Les assertions se tiennent ensemble : promouvoir un second sommet dans les
 * fixtures, ou rétrograder la session, rendrait la démonstration mensongère.
 */
describe("compte courant de la démonstration", () => {
  it("place Samuel Talla seul au sommet de l'annuaire", () => {
    const sommets = UTILISATEURS_DEMO.filter((utilisateur) => utilisateur.role === "SUPER_ADMIN");

    expect(sommets.map((utilisateur) => `${utilisateur.prenom} ${utilisateur.nom}`)).toEqual([
      "Samuel Talla",
    ]);
    expect(sommets[0]?.id).toBe(UTILISATEUR_DEMO.id);
  });

  it("délivre Samuel Talla comme session par défaut, avec tous les droits du contrat", async () => {
    const session = await new MockAdminRepository().getSession();

    expect(session.utilisateur.id).toBe(UTILISATEUR_DEMO.id);
    expect(`${session.utilisateur.prenom} ${session.utilisateur.nom}`).toBe("Samuel Talla");
    expect(session.utilisateur.role).toBe("SUPER_ADMIN");
    expect(session.permissions).toEqual([...permissionsDu("SUPER_ADMIN")]);
  });

  it("ne montre pas une fiche qui contredit la session", async () => {
    const depot = new MockAdminRepository();
    const [session, comptes] = await Promise.all([depot.getSession(), depot.listUtilisateurs()]);
    const courant = comptes.find((compte) => compte.id === session.utilisateur.id);

    expect(courant?.role).toBe(session.utilisateur.role);
  });

  it("réserve la gestion des rôles au sommet", () => {
    for (const role of ["ADMIN", "CHEF_DE_PROJET", "CLIENT"] as const) {
      expect(permissionsDu(role)).not.toContain("users.manageRoles");
      expect(sessionPourRole(role).permissions).not.toContain("users.manageRoles");
    }
  });
});

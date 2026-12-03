import { beforeEach, describe, expect, it } from "vitest";

import { UTILISATEURS_DEMO } from "@/fixtures/utilisateurs";
import { UTILISATEUR_DEMO } from "@/fixtures/session";

import { UtilisateursEnMemoire } from "../utilisateurs-en-memoire";

import type { RoleKey } from "@contracts/roles";
import type { UtilisateurGestion } from "@/schemas/utilisateurs";

const IDS = {
  nadine: "b1c2d3e4-1111-4a5b-8c9d-000000000001",
  claude: "b1c2d3e4-2222-4a5b-8c9d-000000000002",
  marie: "b1c2d3e4-3333-4a5b-8c9d-000000000003",
  sylvia: "b1c2d3e4-5555-4a5b-8c9d-000000000005",
  boris: "b1c2d3e4-6666-4a5b-8c9d-000000000006",
  georges: "b1c2d3e4-7777-4a5b-8c9d-000000000007",
} as const;

// La session de la plateforme est Samuel Talla, super administrateur : c'est le
// cas nominal. Les cas de restriction nomment explicitement un rôle plus bas.
function magasin(
  role: RoleKey = "SUPER_ADMIN",
  source: readonly UtilisateurGestion[] = UTILISATEURS_DEMO
): UtilisateursEnMemoire {
  return new UtilisateursEnMemoire(source, { id: UTILISATEUR_DEMO.id, role });
}

describe("UtilisateursEnMemoire", () => {
  let depot: UtilisateursEnMemoire;

  beforeEach(() => {
    depot = magasin();
  });

  it("liste l'annuaire trié par autorité", async () => {
    const utilisateurs = await depot.lister();

    expect(utilisateurs).toHaveLength(UTILISATEURS_DEMO.length);
    expect(utilisateurs[0]!.role).toBe("SUPER_ADMIN");
  });

  it("refuse la lecture à un rôle sans permission", async () => {
    await expect(magasin("CHEF_DE_PROJET").lister()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(magasin("CLIENT").lister()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("aligne le rôle de l'acteur sur la session", async () => {
    const utilisateurs = await magasin("SUPER_ADMIN").lister();
    const acteur = utilisateurs.find((u) => u.id === UTILISATEUR_DEMO.id);

    expect(acteur?.role).toBe("SUPER_ADMIN");
  });

  it("modifie l'identité d'un compte inférieur et compacte le téléphone", async () => {
    const modifie = await depot.modifierIdentite(IDS.sylvia, {
      prenom: "Sylvia",
      nom: "Ewane Ngo",
      telephone: "+237 6 71 44 55 66",
      pays: "Cameroun",
    });

    expect(modifie.nom).toBe("Ewane Ngo");
    expect(modifie.telephone).toBe("+237671445566");
    expect(modifie.misAJourLe).not.toBe(UTILISATEURS_DEMO[5]!.misAJourLe);
  });

  it("autorise l'édition de sa propre identité", async () => {
    const modifie = await depot.modifierIdentite(UTILISATEUR_DEMO.id, {
      prenom: "Samuel",
      nom: "Talla Ebodé",
      telephone: null,
      pays: "Cameroun",
    });

    expect(modifie.nom).toBe("Talla Ebodé");
  });

  it("refuse l'édition d'un compte de même rang", async () => {
    await expect(
      magasin("ADMIN").modifierIdentite(IDS.claude, {
        prenom: "Claude",
        nom: "Ndzana",
        telephone: null,
        pays: "Cameroun",
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refuse une identité invalide", async () => {
    await expect(
      depot.modifierIdentite(IDS.sylvia, {
        prenom: null,
        nom: "   ",
        telephone: null,
        pays: null,
      })
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("attribue un rôle inférieur quand l'acteur en a le droit", async () => {
    const promu = await magasin("SUPER_ADMIN").changerRole(IDS.sylvia, {
      role: "CHEF_DE_PROJET",
    });

    expect(promu.role).toBe("CHEF_DE_PROJET");
  });

  it("refuse l'attribution d'un rôle hors hiérarchie", async () => {
    const superAdmin = magasin("SUPER_ADMIN");

    // Le sommet ne s'attribue pas depuis l'interface…
    await expect(
      superAdmin.changerRole(IDS.sylvia, { role: "SUPER_ADMIN" })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    // … et le seul super administrateur ne se déclasse pas lui-même.
    await expect(
      superAdmin.changerRole(UTILISATEUR_DEMO.id, { role: "ADMIN" })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refuse un changement de rôle à un administrateur sans users.manageRoles", async () => {
    await expect(
      magasin("ADMIN").changerRole(IDS.sylvia, { role: "CHEF_DE_PROJET" })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refuse de changer le rôle d'un compte révoqué", async () => {
    await expect(
      magasin("SUPER_ADMIN").changerRole(IDS.georges, { role: "CHEF_DE_PROJET" })
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("révoque un compte actif puis refuse de le révoquer à nouveau", async () => {
    const revoque = await depot.revoquer(IDS.sylvia);

    expect(revoque.statut).toBe("REVOQUE");
    expect(revoque.supprimeLe).not.toBeNull();

    await expect(depot.revoquer(IDS.sylvia)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("interdit de se révoquer soi-même", async () => {
    await expect(depot.revoquer(UTILISATEUR_DEMO.id)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("réactive un compte révoqué dans son statut antérieur", async () => {
    const reactive = await depot.reactiver(IDS.georges);

    expect(reactive.statut).toBe("ACTIF");
    expect(reactive.supprimeLe).toBeNull();
  });

  it("refuse de réactiver un compte qui ne l'est pas", async () => {
    await expect(depot.reactiver(IDS.sylvia)).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });

  it("répond NOT_FOUND pour un identifiant inconnu ou invalide", async () => {
    await expect(depot.revoquer("inconnu")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      depot.revoquer("b1c2d3e4-9999-4a5b-8c9d-000000000099")
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuse deux identifiants ou deux adresses identiques", () => {
    expect(() =>
      magasin("ADMIN", [
        UTILISATEURS_DEMO[0]!,
        { ...UTILISATEURS_DEMO[1]!, id: UTILISATEURS_DEMO[0]!.id },
      ])
    ).toThrow(/identifiant/i);

    expect(() =>
      magasin("ADMIN", [
        UTILISATEURS_DEMO[0]!,
        { ...UTILISATEURS_DEMO[1]!, email: UTILISATEURS_DEMO[0]!.email },
      ])
    ).toThrow(/adresse/i);
  });

  it("refuse une fixture au statut incohérent", () => {
    expect(() =>
      magasin("ADMIN", [
        { ...UTILISATEURS_DEMO[0]!, statut: "REVOQUE", supprimeLe: null },
      ])
    ).toThrow(/invalide/i);
  });

  it("rend une copie : muter le résultat ne touche pas l'annuaire", async () => {
    const utilisateurs = await depot.lister();
    utilisateurs[0]!.nom = "Corrompu";

    const relus = await depot.lister();
    expect(relus[0]!.nom).not.toBe("Corrompu");
  });
});

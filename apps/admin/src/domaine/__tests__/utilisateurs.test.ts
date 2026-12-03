import { describe, expect, it } from "vitest";

import {
  dernierEcrit,
  filtrerUtilisateurs,
  mesuresUtilisateurs,
  nomComplet,
  normaliserTelephone,
  peutAgirSur,
  rolesAttribuables,
  telephoneValide,
  trierUtilisateurs,
  verifierChangementRole,
  verifierModificationIdentite,
  verifierReactivation,
  verifierRevocation,
} from "@/domaine/utilisateurs";
import { UTILISATEURS_DEMO } from "@/fixtures/utilisateurs";
import { FILTRES_UTILISATEURS_VIDES } from "@/schemas/utilisateurs";

import type { ActeurUtilisateurs } from "@/domaine/utilisateurs";
import type { UtilisateurGestion } from "@/schemas/utilisateurs";

const ADMIN: ActeurUtilisateurs = { id: "acteur-admin", role: "ADMIN" };
const SUPER: ActeurUtilisateurs = { id: "acteur-super", role: "SUPER_ADMIN" };

function utilisateur(partiel: Partial<UtilisateurGestion> = {}): UtilisateurGestion {
  return { ...UTILISATEURS_DEMO[0]!, ...partiel };
}

describe("domaine des utilisateurs", () => {
  it("compose le nom d'usage sans espace superflu", () => {
    expect(nomComplet({ prenom: "Samuel", nom: "Talla" })).toBe("Samuel Talla");
    expect(nomComplet({ prenom: null, nom: "Talla" })).toBe("Talla");
  });

  it("compacte un numéro et tolère les séparateurs de lecture", () => {
    expect(normaliserTelephone("+237 6 99 12 34 56")).toBe("+237699123456");
    expect(normaliserTelephone("  ")).toBeNull();
    expect(normaliserTelephone(null)).toBeNull();
    expect(telephoneValide("+237 6 99 12 34 56")).toBe(true);
    expect(telephoneValide("12345")).toBe(false);
    expect(telephoneValide("69912abc56")).toBe(false);
    expect(telephoneValide(null)).toBe(true);
  });

  it("n'attribue que des rôles strictement inférieurs au sien", () => {
    expect(rolesAttribuables("SUPER_ADMIN")).toEqual([
      "CLIENT",
      "CHEF_DE_PROJET",
      "ADMIN",
    ]);
    expect(rolesAttribuables("ADMIN")).toEqual(["CLIENT", "CHEF_DE_PROJET"]);
    expect(rolesAttribuables("CHEF_DE_PROJET")).toEqual(["CLIENT"]);
    expect(rolesAttribuables("CLIENT")).toEqual([]);
  });

  it("interdit d'agir sur soi-même, un pair ou un supérieur", () => {
    const cible = utilisateur({ id: "cible", role: "CHEF_DE_PROJET" });

    expect(peutAgirSur(SUPER, cible)).toBe(true);
    expect(peutAgirSur(ADMIN, cible)).toBe(true);
    expect(peutAgirSur(ADMIN, utilisateur({ id: "autre", role: "ADMIN" }))).toBe(false);
    expect(peutAgirSur(ADMIN, utilisateur({ id: "autre", role: "SUPER_ADMIN" }))).toBe(false);
    expect(peutAgirSur(ADMIN, { id: ADMIN.id, role: "ADMIN" })).toBe(false);
  });

  it("autorise l'édition de sa propre identité mais pas celle d'un pair", () => {
    expect(verifierModificationIdentite(ADMIN, utilisateur({ id: ADMIN.id }))).toBeNull();
    expect(
      verifierModificationIdentite(ADMIN, utilisateur({ id: "pair", role: "ADMIN" }))
    ).toBe("HORS_PORTEE");
  });

  it("refuse un changement de rôle hors portée", () => {
    const cible = utilisateur({ id: "cible", role: "CLIENT" });

    expect(verifierChangementRole(ADMIN, cible, "CHEF_DE_PROJET")).toBeNull();
    expect(verifierChangementRole(ADMIN, cible, "ADMIN")).toBe("ROLE_NON_ATTRIBUABLE");
    expect(verifierChangementRole(ADMIN, cible, "SUPER_ADMIN")).toBe("ROLE_NON_ATTRIBUABLE");
    expect(
      verifierChangementRole(ADMIN, utilisateur({ id: "pair", role: "ADMIN" }), "CLIENT")
    ).toBe("HORS_PORTEE");
    expect(
      verifierChangementRole(ADMIN, utilisateur({ id: ADMIN.id, role: "CHEF_DE_PROJET" }), "CLIENT")
    ).toBe("SOI_MEME");
    expect(
      verifierChangementRole(
        ADMIN,
        utilisateur({ id: "revoque", role: "CLIENT", statut: "REVOQUE" }),
        "CHEF_DE_PROJET"
      )
    ).toBe("COMPTE_REVOQUE");
  });

  it("garde la révocation et la réactivation cohérentes", () => {
    const actif = utilisateur({ id: "actif", role: "CLIENT", statut: "ACTIF" });
    const revoque = utilisateur({ id: "revoque", role: "CLIENT", statut: "REVOQUE" });

    expect(verifierRevocation(ADMIN, actif)).toBeNull();
    expect(verifierRevocation(ADMIN, revoque)).toBe("DEJA_REVOQUE");
    expect(verifierRevocation(ADMIN, { ...actif, id: ADMIN.id })).toBe("SOI_MEME");
    expect(verifierRevocation(ADMIN, utilisateur({ id: "pair", role: "ADMIN" }))).toBe(
      "HORS_PORTEE"
    );

    expect(verifierReactivation(ADMIN, revoque)).toBeNull();
    expect(verifierReactivation(ADMIN, actif)).toBe("DEJA_ACTIF");
  });

  it("filtre sur le rôle, le statut et un terme sans accents", () => {
    const parRole = filtrerUtilisateurs(UTILISATEURS_DEMO, {
      ...FILTRES_UTILISATEURS_VIDES,
      role: "CLIENT",
    });
    expect(parRole).toHaveLength(3);

    const invites = filtrerUtilisateurs(UTILISATEURS_DEMO, {
      ...FILTRES_UTILISATEURS_VIDES,
      statut: "INVITE",
    });
    expect(invites.map((u) => u.prenom)).toEqual(["Boris"]);

    const accent = filtrerUtilisateurs(UTILISATEURS_DEMO, {
      ...FILTRES_UTILISATEURS_VIDES,
      recherche: "samuel",
    });
    expect(accent.map((u) => u.prenom)).toEqual(["Samuel"]);

    const courriel = filtrerUtilisateurs(UTILISATEURS_DEMO, {
      ...FILTRES_UTILISATEURS_VIDES,
      recherche: "claude.ndzana",
    });
    expect(courriel.map((u) => u.nom)).toEqual(["Ndzana"]);
  });

  it("trie par autorité décroissante puis par nom", () => {
    const tries = trierUtilisateurs(UTILISATEURS_DEMO);

    expect(tries[0]!.role).toBe("SUPER_ADMIN");
    expect(tries.at(-1)!.role).toBe("CLIENT");
    const clients = tries.filter((u) => u.role === "CLIENT").map((u) => u.nom);
    expect(clients).toEqual(["Atangana", "Essomba", "Ewane"]);
  });

  it("compte les statuts et retient la dernière écriture", () => {
    const mesures = mesuresUtilisateurs(UTILISATEURS_DEMO);

    expect(mesures).toEqual({ total: 8, actifs: 6, invites: 1, revoques: 1 });
    expect(dernierEcrit(UTILISATEURS_DEMO)).toBe("2026-09-27T16:45:00.000Z");
    expect(dernierEcrit([])).toBeNull();
  });
});

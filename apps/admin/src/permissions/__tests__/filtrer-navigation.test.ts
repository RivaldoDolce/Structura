import { describe, expect, it } from "vitest";

import { Home } from "lucide-react";

import { filtrerEntrees, filtrerGroupes } from "@/permissions/filtrer-navigation";
import type { EntreeNavigation, GroupeNavigation } from "@/types/navigation";

/**
 * Le filtre de navigation est ergonomique, jamais une protection (cahier §28.2).
 * Une entrée dont le rôle n'a pas la permission disparaît de la liste ; une
 * entrée dont le module n'est pas encore livré est conservée mais signalée —
 * un lien mort serait pire qu'une entrée explicitement indisponible.
 */
const entrees: EntreeNavigation[] = [
  {
    id: "dashboard",
    libelle: "Tableau de bord",
    route: "/",
    permission: "dashboard.read",
    disponible: true,
    icone: Home,
  },
  {
    id: "sections",
    libelle: "Sections",
    route: "/structure/sections",
    permission: "sections.read",
    disponible: false,
    icone: Home,
  },
  {
    id: "leads",
    libelle: "Leads",
    route: "/leads",
    permission: "leads.read",
    disponible: false,
    icone: Home,
  },
  {
    id: "utilisateurs",
    libelle: "Utilisateurs",
    route: "/systeme/utilisateurs",
    permission: "users.read",
    disponible: false,
    icone: Home,
  },
  {
    id: "parametres",
    libelle: "Paramètres",
    route: "/systeme/parametres",
    permission: "settings.read",
    disponible: false,
    icone: Home,
  },
];

describe("filtrage de la navigation par permission", () => {
  it("conserve uniquement les entrées que le rôle est censé ouvrir", () => {
    const ids = filtrerEntrees(entrees, "CHEF_DE_PROJET").map((entree) => entree.id);
    expect(ids).toEqual(["dashboard", "sections", "leads"]);
  });

  it("retire toute l'administration au rôle CLIENT", () => {
    expect(filtrerEntrees(entrees, "CLIENT")).toEqual([]);
  });

  it("donne à SUPER_ADMIN la navigation complète", () => {
    expect(filtrerEntrees(entrees, "SUPER_ADMIN")).toHaveLength(entrees.length);
  });

  it("ne détruit pas l'entrée d'un module non livré appartenant au périmètre", () => {
    const [sections] = filtrerEntrees(entrees, "ADMIN").filter((e) => e.id === "sections");
    expect(sections?.disponible).toBe(false);
  });

  it("réserve aux rôles d'administration un module sans permission définie au cahier", () => {
    const moduleNonCadre: EntreeNavigation = {
      id: "devis",
      libelle: "Devis",
      route: "/relation/devis",
      // §28.1 ne définit pas encore de permission `devis.*`.
      permission: null,
      disponible: false,
      icone: Home,
    };

    // Échec par défaut : sans permission au catalogue, l'entrée n'est pas
    // exposée à un rôle dont les droits n'ont pas été écrits.
    expect(filtrerEntrees([moduleNonCadre], "CHEF_DE_PROJET")).toEqual([]);
    expect(filtrerEntrees([moduleNonCadre], "CLIENT")).toEqual([]);
    expect(filtrerEntrees([moduleNonCadre], "ADMIN")).toHaveLength(1);
    expect(filtrerEntrees([moduleNonCadre], "SUPER_ADMIN")).toHaveLength(1);
  });

  it("filtre les groupes entiers qui n'ont plus aucune entrée visible", () => {
    const groupes: GroupeNavigation[] = [
      { id: "accueil", libelle: "Accueil", entrees: [entrees[0]!] },
      { id: "relation-client", libelle: "Relation client", entrees: [entrees[2]!] },
      { id: "systeme", libelle: "Système", entrees: [entrees[3]!, entrees[4]!] },
    ];

    const pourClient = filtrerGroupes(groupes, "CLIENT");
    expect(pourClient).toEqual([]);

    const pourChef = filtrerGroupes(groupes, "CHEF_DE_PROJET").map((groupe) => groupe.id);
    expect(pourChef).toEqual(["accueil", "relation-client"]);
  });
});

import { describe, expect, it } from "vitest";

import { LIBELLES_PERMISSIONS, PERMISSIONS, permissionsDu } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";
import type { Permission } from "@contracts/permissions";

import { FAMILLES_DE_DROITS, groupesDeDroits, resuméDeDroits } from "../droits";

const ROLES: RoleKey[] = ["CLIENT", "CHEF_DE_PROJET", "ADMIN", "SUPER_ADMIN"];

const LIBELLES_CONTRAT = Object.values(LIBELLES_PERMISSIONS) as string[];

/**
 * « Qu'est-ce que je peux faire ici ? » doit se répondre à l'écran.
 *
 * La session porte une liste de permissions brutes (`leads.update`, …) : lue
 * telle quelle, elle reste une grille de base de données. Ces règles garantissent
 * que l'interface peut la traduire sans rien perdre — la liste des droits d'un
 * compte est le seul endroit de l'application où un opérateur comprend ce que
 * son rôle veut dire.
 *
 * Trois propriétés, toutes testables : chaque permission tombe dans **une seule**
 * famille, aucune n'est perdue, et les familles se suivent dans l'ordre du
 * travail (du pilotage à l'administration) et non alphabétiquement.
 */

describe("groupesDeDroits", () => {
  it("classe chaque permission du contrat, exactement une fois, pour chaque rôle", () => {
    for (const role of ROLES) {
      const attendues = [...permissionsDu(role)];
      const classees = groupesDeDroits(attendues).flatMap((groupe) => groupe.droits.map((droit) => droit.permission));

      expect(classees).toHaveLength(attendues.length);
      expect(new Set(classees).size).toBe(attendues.length);
      expect([...classees].sort()).toEqual([...attendues].sort());
    }
  });

  it("suit l'ordre du travail et n'affiche pas une famille vide", () => {
    const familles = groupesDeDroits(permissionsDu("SUPER_ADMIN")).map((groupe) => groupe.famille);

    expect(familles).toEqual(FAMILLES_DE_DROITS.map((famille) => famille.libelle));
  });

  it("écrit les droits avec les mots du contrat", () => {
    const libelles = groupesDeDroits(permissionsDu("ADMIN")).flatMap((groupe) =>
      groupe.droits.map((droit) => droit.libelle)
    );

    expect(libelles.every((libelle) => LIBELLES_CONTRAT.includes(libelle))).toBe(true);
    // Un libellé seul ne suffit pas : deux permissions peuvent se ressembler,
    // l'écran doit garder la clé pour ne pas les confondre.
    expect(libelles).toHaveLength(permissionsDu("ADMIN").length);
  });

  it("fait disparaître une famille entière plutôt que de la vider", () => {
    // Le chef de projet voit des chantiers, pas des comptes : la famille
    // « Administration » ne doit pas apparaître avec zéro ligne.
    const familles = groupesDeDroits(permissionsDu("CHEF_DE_PROJET")).map((groupe) => groupe.famille);

    expect(familles).not.toContain("Administration");
  });

  it("rend une liste vide pour une session sans droit", () => {
    expect(groupesDeDroits([])).toEqual([]);
  });

  it("ignore une permission que le contrat ne connaît pas", () => {
    // La session arrivera d'un transport HTTP : une clé forgée ne doit pas
    // s'afficher comme un droit, pas plus qu'elle n'en ouvre un.
    const groupes = groupesDeDroits(["conduite.voiture", "users.read", "leads.delete"]);

    expect(groupes.flatMap((groupe) => groupe.droits.map((droit) => droit.permission))).toEqual([
      "users.read",
    ]);
    // Deux clés forgées, un seul droit vrai : le résumé ne compte pas
    // ce qui n'existe pas.
    expect(resuméDeDroits(["conduite.voiture", "leads.delete"])).toBe("Aucun droit");
  });

  it("ne laisse aucune permission sans famille", () => {
    // Garde-fou d'architecture : toute permission ajoutée au contrat doit être
    // rattachée à une famille, sinon elle devient invisible à l'écran.
    const racinesConnues = new Set(FAMILLES_DE_DROITS.flatMap((famille) => famille.racines));
    const orphelines = (PERMISSIONS as readonly Permission[]).filter(
      (permission) => !racinesConnues.has(permission.split(".")[0]!)
    );

    expect(orphelines).toEqual([]);
  });
});

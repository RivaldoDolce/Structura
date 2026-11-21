import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { NAVIGATION } from "../table-navigation";

/**
 * La table de navigation est une donnée de production : une faute de frappe
 * y produit soit un 404, soit un module invisible pour un rôle qui en a
 * besoin. Ces contrôles gardent l'architecture conforme au cahier §46 sans
 * faire confiance à une relecture.
 */
describe("table de navigation", () => {
  const entrees = NAVIGATION.flatMap((groupe) => groupe.entrees);

  it("reproduit les sept groupes du cahier §46, dans l'ordre", () => {
    expect(NAVIGATION.map((groupe) => groupe.id)).toEqual([
      "accueil",
      "structure",
      "contenu",
      "catalogue",
      "relation-client",
      "operations",
      "systeme",
    ]);
  });

  it("déclare chaque module une seule fois dans toute la table", () => {
    const identifiants = entrees.map((entree) => entree.id);
    expect(new Set(identifiants).size).toBe(identifiants.length);
  });

  it("ne déclare deux fois ni le même module ni la même route", () => {
    const routes = entrees.map((entree) => entree.route);
    expect(new Set(routes).size).toBe(routes.length);
  });

  it("donne à chaque entrée un libellé, une icône et une permission déclarée", () => {
    for (const entree of entrees) {
      expect(entree.libelle.trim().length, `libellé vide : ${entree.id}`).toBeGreaterThan(0);
      expect(entree.icone, `icône absente : ${entree.id}`).toBeTruthy();
      // `null` est une décision écrite (module hors §28.1) ; `undefined`
      // serait un oubli, et ouvrirait la navigation à tout le monde.
      expect(entree.permission, `permission non déclarée : ${entree.id}`).not.toBeUndefined();
    }
  });

  it("n'expose un module livré que sur une permission du catalogue", () => {
    for (const entree of entrees.filter((candidat) => candidat.disponible)) {
      expect(entree.permission, `module livré sans permission : ${entree.id}`).not.toBeNull();
    }
  });

  it("ne marque livré que ce qui a une route réellement montée", () => {
    // Marquer un module livré sans monter sa route enverrait l'opérateur vers
    // « Écran en préparation » depuis un lien actif : le pire des deux mondes.
    const cheminRouter = existsSync(resolve(process.cwd(), "src/app/router.tsx"))
      ? resolve(process.cwd(), "src/app/router.tsx")
      : resolve(process.cwd(), "apps/admin/src/app/router.tsx");
    const source = readFileSync(cheminRouter, "utf8");

    for (const entree of entrees) {
      if (!entree.disponible || entree.route === "/") {
        continue;
      }
      expect(source, `route non montée pour un module livré : ${entree.id}`).toContain(
        `path="${entree.route.slice(1)}"`
      );
    }
  });

  it("donne à chaque groupe au moins une entrée", () => {
    for (const groupe of NAVIGATION) {
      expect(groupe.entrees.length, `groupe vide : ${groupe.id}`).toBeGreaterThan(0);
      expect(groupe.libelle.trim().length).toBeGreaterThan(0);
    }
  });

  it("écrit des routes absolues d'application", () => {
    for (const entree of entrees) {
      expect(entree.route, `route invalide : ${entree.id}`).toMatch(/^\/[a-z0-9/-]*$/);
    }
  });
});

import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Garde-fous statiques du back-office.
 *
 * Ce sont des règles qu'aucun test de rendu ne peut attraper : un écran qui
 * lit une fixture fonctionne parfaitement en développement et casse le jour
 * de la bascule sur l'API. Elles sont donc vérifiées ici, sur le code source,
 * et échouent le lot comme n'importe quel autre test.
 */

const RACINE = join(process.cwd(), "src");

/** Tous les fichiers source de l'application, tests exclus. */
function sources(): { chemin: string; contenu: string }[] {
  const trouves: { chemin: string; contenu: string }[] = [];

  const parcourir = (dossier: string): void => {
    for (const entree of readdirSync(dossier, { withFileTypes: true })) {
      const chemin = join(dossier, entree.name);
      if (entree.isDirectory()) {
        if (entree.name !== "__tests__") {
          parcourir(chemin);
        }
        continue;
      }
      if (/\.(ts|tsx|css)$/.test(entree.name)) {
        trouves.push({ chemin: relative(RACINE, chemin), contenu: readFileSync(chemin, "utf8") });
      }
    }
  };

  parcourir(RACINE);
  return trouves;
}

const FICHIERS = sources();
const chemins = (predicate: (chemin: string) => boolean): string[] =>
  FICHIERS.filter(({ chemin }) => predicate(chemin)).map(({ chemin }) => chemin);

/** Socle non visuel : données, règles, formats. */
const estSocle = (chemin: string) =>
  ["lib/", "types/", "hooks/", "repositories/", "schemas/", "permissions/", "navigation/"].some(
    (prefixe) => chemin.startsWith(prefixe)
  );

describe("garde-fous : séparation des couches", () => {
  it("n'autorise aucun composant visuel dans le socle non visuel", () => {
    const coupables: string[] = [];
    for (const { chemin, contenu } of FICHIERS) {
      if (!estSocle(chemin)) {
        continue;
      }
      if (/from "@\/(components|features)\//.test(contenu)) {
        coupables.push(chemin);
      }
    }
    // `types/navigation.ts` porte le type d'icône : un type, pas un composant.
    expect(coupables).toEqual([]);
  });

  it("n'autorise aucun composant d'écran dans les primitives", () => {
    const coupables: string[] = [];
    for (const { chemin, contenu } of FICHIERS) {
      if (!chemin.startsWith("components/ui/")) {
        continue;
      }
      if (/from "@\/features\//.test(contenu)) {
        coupables.push(chemin);
      }
    }
    expect(coupables).toEqual([]);
  });
});

describe("garde-fous : sources de données", () => {
  it("confine les fixtures au dépôt mock et aux tests", () => {
    const lecteurs = FICHIERS.filter(({ contenu }) => /from "@\/fixtures\//.test(contenu)).map(
      ({ chemin }) => chemin
    );

    const autorises = lecteurs.filter(
      (chemin) =>
        chemin.startsWith("repositories/mock-admin-repository.ts") || chemin.includes("__tests__")
    );
    expect(lecteurs.sort()).toEqual(autorises.sort());
  });

  it("interdit tout accès réseau hors du dépôt de données", () => {
    const coupables = chemins((chemin) => !chemin.startsWith("repositories/")).filter((chemin) =>
      /\bfetch\s*\(|XMLHttpRequest/.test(
        FICHIERS.find((fichier) => fichier.chemin === chemin)?.contenu ?? ""
      )
    );
    expect(coupables).toEqual([]);
  });
});

describe("garde-fous : sécurité et secrets", () => {
  it("n'embarque aucune variable d'environnement", () => {
    const coupables: string[] = [];
    for (const { chemin, contenu } of FICHIERS) {
      if (contenu.includes("import.meta.env")) {
        coupables.push(chemin);
      }
    }
    // Un back-office ne lit aucune variable de build : sa configuration vient
    // du serveur, et rien ne doit pouvoir être réécrit depuis le bundle.
    expect(coupables).toEqual([]);
  });

  it("n'accède jamais au client Prisma ni aux secrets du serveur", () => {
    const coupables: string[] = [];
    for (const { chemin, contenu } of FICHIERS) {
      if (/@prisma\/client|from "\.\.\/.*prisma|process\.env/.test(contenu)) {
        coupables.push(chemin);
      }
    }
    expect(coupables).toEqual([]);
  });

  it("n'injecte jamais de HTML brut dans l'interface", () => {
    const coupables: string[] = [];
    for (const { chemin, contenu } of FICHIERS) {
      if (contenu.includes("dangerouslySetInnerHTML") || contenu.includes("innerHTML")) {
        coupables.push(chemin);
      }
    }
    // Un contenu non fiable reste du texte : le back-office n'a rien à
    // rendre de la balise (§23 du pack UI/UX).
    expect(coupables).toEqual([]);
  });
});
describe("garde-fous : discipline des tokens", () => {
  const couleurEnDur = /#(?:[0-9a-f]{3}|[0-9a-f]{6})\b/i;

  it("interdit toute couleur écrite en dur dans le code", () => {
    const coupables: string[] = [];
    for (const { chemin, contenu } of FICHIERS) {
      if (chemin.endsWith(".css")) {
        continue;
      }
      if (couleurEnDur.test(contenu)) {
        coupables.push(chemin);
      }
    }
    // Une couleur hors de `admin.css` échappe au thème : elle garde son
    // contraste d'un seul mode et casse la bascule en silence.
    expect(coupables).toEqual([]);
  });

  it("n'autorise les couleurs que dans les blocs de thème de la feuille de style", () => {
    const feuille = FICHIERS.find((fichier) => fichier.chemin === "styles/admin.css");
    expect(feuille).toBeDefined();

    const contenu = feuille?.contenu ?? "";
    const blocs = Array.from(contenu.matchAll(/\{(?:[^}{]|\{)*\}/g), (bloc) => bloc[0]);
    const horsThemes = blocs.filter(
      (bloc) => !bloc.includes("--couleur-") && couleurEnDur.test(bloc)
    );
    expect(horsThemes).toEqual([]);
  });
});

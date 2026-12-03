import { existsSync, readFileSync, readdirSync } from "node:fs";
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

const RACINE = existsSync(join(process.cwd(), "apps/admin/src"))
  ? join(process.cwd(), "apps/admin/src")
  : join(process.cwd(), "src");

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
  [
    "domaine/",
    "lib/",
    "types/",
    "hooks/",
    "repositories/",
    "schemas/",
    "permissions/",
    "navigation/",
  ].some((prefixe) => chemin.startsWith(prefixe));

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

  /**
   * Tailwind ignore silencieusement un utilitaire dont le jeton n'existe pas :
   * `bg-overlay` sans `--color-overlay` ne produit aucune règle et le voile
   * d'une couche modale reste invisible, sans le moindre avertissement. Ce
   * contrôle transforme cette panne muette en échec de test.
   */
  describe("les utilitaires employés existent réellement", () => {
    const feuille =
      FICHIERS.find((fichier) => fichier.chemin === "styles/admin.css")?.contenu ?? "";

    const jetons = (prefixe: string): Set<string> =>
      new Set(
        Array.from(
          feuille.matchAll(new RegExp(`--${prefixe}-([a-z0-9-]+)\\s*:`, "g")),
          (m) => m[1]!
        )
      );

    const COULEURS = jetons("color");
    const OMBRES = jetons("shadow");

    /** Valeurs d'utilitaire qui ne désignent pas une couleur du thème. */
    const NON_COULEUR = new Set([
      "transparent",
      "current",
      "inherit",
      "white",
      "black",
      "none",
      "auto",
      "full",
      "hidden",
      "collapse",
      "collapsed",
      "separate",
      "dashed",
      "dotted",
      "solid",
      ..."b t r l x y s e".split(" "), // côtés d'une bordure
      ..."xs sm base lg xl 2xl 3xl 4xl 5xl 6xl mesure".split(" "), // corps de texte
      ..."left right center justify start end pretty balance wrap nowrap ellipsis clip".split(" "),
    ]);

    const PREFIXES_COULEUR =
      "bg|text|border|divide|ring|outline|fill|stroke|placeholder|decoration|caret|accent|from|to|via";

    /**
     * Valeurs qui portent une longueur, pas une couleur, alors que leur
     * famille est une famille de couleur : `outline-offset-2` est la seule
     * connue. L'exemption est nommée, donc revue, et non un trou dans le
     * contrôle.
     */
    const NON_COULEUR_PAR_PREFIXE: Record<string, readonly string[]> = {
      outline: ["offset-0", "offset-1", "offset-2", "offset-4", "offset-8"],
    };

    /** Côtés d'un filet ou d'une bordure : `border-l-accent` vaut `accent`. */
    const COTES = ["x", "y", "s", "e", "t", "r", "b", "l"];

    /** Vrai si l'utilitaire désigne bien une couleur du pont de thème. */
    function estCouleur(prefixe: string, valeur: string): boolean {
      if (COULEURS.has(valeur) || (NON_COULEUR_PAR_PREFIXE[prefixe] ?? []).includes(valeur)) {
        return true;
      }
      // Un filet peut être posé sur un seul côté : `border-l-accent` est bien
      // l'accent du thème, `border-l-2` une épaisseur. Le côté ne décide donc
      // de rien, et c'est ce qui reste qui doit exister dans le pont.
      // Seul `border` accepte un côté : ailleurs, `bg-l-accent` n'existe pas et
      // doit continuer d'être signalé.
      if (prefixe !== "border") {
        return false;
      }
      const cote = COTES.find((lettre) => valeur.startsWith(`${lettre}-`));
      if (cote === undefined) {
        return false;
      }
      const reste = valeur.slice(cote.length + 1);
      return COULEURS.has(reste) || /^\d+$/.test(reste);
    }

    /** Utilitaire → jeton manquant, dans tout le code source. */
    function utilitairesInconnus(): string[] {
      const motif = new RegExp(`(?:^|["'\`\\s:])(${PREFIXES_COULEUR})-([a-z][a-z0-9-]*)`, "g");
      const fautes: string[] = [];

      for (const { chemin, contenu } of FICHIERS) {
        if (chemin.endsWith(".css")) {
          continue;
        }
        // Les valeurs entre crochets (`transition-[background-color,…]`) ne
        // sont pas des utilitaires : elles sont retirées avant l'analyse.
        for (const trouve of contenu.replace(/\[[^\]]*\]/g, " ").matchAll(motif)) {
          const prefixe = trouve[1]!;
          const valeur = trouve[2]!;
          if (estCouleur(prefixe, valeur) || NON_COULEUR.has(valeur) || /^\d+$/.test(valeur)) {
            continue;
          }
          fautes.push(`${chemin} : ${prefixe}-${valeur}`);
        }
      }
      return fautes;
    }

    it("n'emploie aucune couleur absente du pont de thème", () => {
      expect(utilitairesInconnus()).toEqual([]);
    });

    it("n'emploie aucune ombre absente de l'échelle d'élévation", () => {
      const fautes: string[] = [];
      for (const { chemin, contenu } of FICHIERS) {
        if (chemin.endsWith(".css")) {
          continue;
        }
        for (const trouve of contenu.matchAll(/(?:^|["'`\s:])shadow-([a-z][a-z0-9-]*)/g)) {
          const valeur = trouve[1]!;
          if (!OMBRES.has(valeur) && valeur !== "none") {
            fautes.push(`${chemin} : shadow-${valeur}`);
          }
        }
      }
      expect(fautes).toEqual([]);
    });
  });

  /**
   * La charte fixe un plancher de 12 px pour le corps de texte, y compris le
   * libellé technique. Un `text-[0.6875rem]` glissé dans une carte se lit bien
   * sur un écran 27" et plus du tout sur un portable : la règle est donc
   * statique, et une taille hors échelle doit être une décision, pas un reste.
   */
  it("n'emploie aucune taille de texte hors de l'échelle", () => {
    const coupables: string[] = [];
    for (const { chemin, contenu } of FICHIERS) {
      if (chemin.endsWith(".css")) {
        continue;
      }
      if (/text-\[[\d.]+rem\]/.test(contenu)) {
        coupables.push(chemin);
      }
    }
    expect(coupables).toEqual([]);
  });
});

describe("garde-fous : copie de l'état du produit", () => {
  /**
   * Une phrase qui décrit l'état de la bascule est une donnée de produit, pas
   * un ornement : recopiée écran par écran, elle vieillit et se met à mentir —
   * cinq écrans affirmaient encore que la vitrine n'était pas branchée. Elle
   * n'a donc le droit d'exister que dans `features/copie-vitrine.ts`.
   */
  it("n'écrit l'état de la bascule nulle part ailleurs que dans sa source", () => {
    const coupables = FICHIERS.filter(
      ({ chemin, contenu }) =>
        chemin !== "features/copie-vitrine.ts" && /n'est pas branch[ée]/.test(contenu)
    ).map(({ chemin }) => chemin);
    expect(coupables).toEqual([]);
  });
});

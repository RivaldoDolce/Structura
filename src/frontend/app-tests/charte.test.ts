import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { themeHexadecimaux, verifierContrastes } from "../../../scripts/contrastes-marque.mjs";
import { colors, THEME_COLOR } from "@/frontend/lib/tokens";

/*
 * Garde-fous de la charte graphique v1.0 (novembre 2026).
 *
 * La charte est un contrat : palette, polices, formes, tailles minimales du
 * verrou de marque. Ces règles ne se voient pas dans une capture d'écran et se
 * défont en un commit — d'où un contrôle sur la feuille de style réelle, sur les
 * sources de production et sur les fichiers du kit, plutôt que sur des copies de
 * valeurs recollées dans un test.
 *
 * Les contrastes ne sont pas recalculés ici : `scripts/contrastes-marque.mjs`
 * porte la seule implémentation et la table des couples, partagées avec la ligne
 * de commande humaine. Deux écritures d'un même contrat finiraient par diverger.
 */

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RACINE_SRC = path.resolve(ICI, "..", "..");
const RACINE_PROJET = path.resolve(RACINE_SRC, "..");
const CHEMIN_CSS = path.join(RACINE_SRC, "app", "globals.css");
const DOSSIER_MARQUE = path.join(RACINE_PROJET, "public", "brand");

const CSS = readFileSync(CHEMIN_CSS, "utf8");
const BLOC_THEME = CSS.match(/@theme\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
const TOKENS_HEX = themeHexadecimaux(CSS);

/** Sources de production : un test n'est pas un composant. */
function sourcesProduction(dossier: string): string[] {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((entree) => {
    const chemin = path.join(dossier, entree.name);
    if (entree.isDirectory()) return sourcesProduction(chemin);
    if (!/\.tsx?$/.test(entree.name) || /\.test\.tsx?$/.test(entree.name)) return [];
    return [chemin];
  });
}

const SOURCES = sourcesProduction(RACINE_SRC).map(
  (chemin) => [path.relative(RACINE_SRC, chemin), readFileSync(chemin, "utf8")] as const
);

describe("Charte — palette et contrastes", () => {
  it("pose les quatre couleurs identitaires de la règle 60 / 30 / 10", () => {
    expect(TOKENS_HEX.get("bleu-nuit")).toBe("#0b1622");
    expect(TOKENS_HEX.get("blanc")).toBe("#ffffff");
    expect(TOKENS_HEX.get("beton")).toBe("#e9ecef");
    expect(TOKENS_HEX.get("laterite")).toBe("#b9561f");
    // Le fond du site EST le bleu nuit identitaire : aucune dérive vers un noir
    // bleuté générique, qui casserait la règle des 60 %.
    expect(TOKENS_HEX.get("fond")).toBe("#0b1622");
  });

  it("expose les couleurs du logo pour que les tracés SVG ne s'inventent aucune teinte", () => {
    expect(TOKENS_HEX.get("gris-beton")).toBe("#5e656c");
    expect(TOKENS_HEX.get("gris-metal")).toBe("#3e4a56");
    expect(TOKENS_HEX.get("signature-clair")).toBe("#e3925f");
    expect(TOKENS_HEX.get("signature-ombre")).toBe("#7a3812");
  });

  it("tient les contrastes mesurés sur chaque couple de la marque", () => {
    const { resultats, echecs } = verifierContrastes(TOKENS_HEX);
    // Le garde-fou du garde-fou : une table vide ne prouverait plus rien.
    expect(resultats.length).toBeGreaterThan(30);
    expect(echecs.map((ligne) => ligne.message)).toEqual([]);
  });

  it("réserve la latérite sèche à la matière et confie le signal texte à ses deux faces", () => {
    // `accent` ne sert qu'en aplat (bouton, liseré, barre) : son texte est blanc.
    expect(TOKENS_HEX.get("accent")).toBe("#b9561f");
    expect(TOKENS_HEX.get("accent-encre")).toBe("#ffffff");
    // Les deux valeurs écrites sont la face claire du logo et la latérite tenue.
    expect(TOKENS_HEX.get("signal")).toBe("#e3925f");
    expect(TOKENS_HEX.get("signal-encre")).toBe("#a64d1c");
  });

  it("ne laisse aucune couleur de l'ancienne marque dans le thème", () => {
    const heritages = [
      "#22d3ee", // cyan blueprint
      "#3b82f6", // bleu structure
      "#1d4ed8",
      "#1a3fa0",
      "#f59e0b", // ambre conversion
      "#d97706",
      "#f1ece2", // ivoire
      "#e3ddd0",
      "#1a1512",
      "#b0703c", // cuivre
      "#8a5a3b",
      "#c8a97e",
      "#2a1e16",
      "#060a12", // noir bleuté générique
    ];

    const presentes = [...TOKENS_HEX.entries()].filter(([, hex]) => heritages.includes(hex));
    expect(presentes).toEqual([]);
    expect(CSS).not.toMatch(
      /--color-(blueprint|steel|safety|cuivre|terre|sable|bois-nuit|line-light):/
    );
  });

  it("garde `tokens.ts` miroir exact du thème et de la couleur d'en-tête mobile", () => {
    const depuisJs = new Set(
      Object.keys(colors).map((nom) =>
        nom.replace(/[A-Z]/g, (lettre) => `-${lettre.toLowerCase()}`)
      )
    );
    const depuisCss = new Set(
      [...BLOC_THEME.matchAll(/--color-([a-z0-9-]+):/g)].map(([, nom]) => nom)
    );

    expect([...depuisCss].filter((nom) => !depuisJs.has(nom))).toEqual([]);
    expect([...depuisJs].filter((nom) => !depuisCss.has(nom))).toEqual([]);
    // La balise `theme-color` n'accepte pas `var()` : elle doit suivre le fond.
    expect(THEME_COLOR.toLowerCase()).toBe(TOKENS_HEX.get("fond"));
  });
});

describe("Charte — polices et formes", () => {
  it("n'emploie que les trois polices de la marque", () => {
    const layout = readFileSync(path.join(RACINE_SRC, "app", "layout.tsx"), "utf8");
    expect(layout).toMatch(/Space_Grotesk/);
    expect(layout).toMatch(/Inter/);
    expect(layout).toMatch(/IBM_Plex_Mono/);
    // Une quatrième voix (serif éditoriale) et le mono historique sont retirés.
    expect(layout).not.toMatch(/Fraunces|JetBrains/);
    expect(BLOC_THEME).not.toMatch(/--font-editorial/);
    expect(SOURCES.filter(([, code]) => /\bfont-editorial\b/.test(code))).toEqual([]);
  });

  it("plafonne tout arrondi à 4 px", () => {
    const rayons = [...BLOC_THEME.matchAll(/--radius-([a-z-]+):\s*(\d+)px/g)].map(
      ([, nom, valeur]) => [nom, Number(valeur)] as const
    );
    expect(rayons.length).toBeGreaterThan(0);
    expect(rayons.filter(([, valeur]) => valeur > 4)).toEqual([]);
    // Pas de pilule : un cartouche de charte a des angles vifs.
    expect(BLOC_THEME).not.toMatch(/--radius-pill/);
    expect(SOURCES.filter(([, code]) => /\brounded-pill\b/.test(code))).toEqual([]);
    // Un arrondi arbitraire hors échelle est une dérive, pas une nuance.
    const derives = SOURCES.flatMap(([chemin, code]) =>
      [...code.matchAll(/\brounded-\[(\d+(?:\.\d+)?)(px|rem)\]/g)]
        .filter(([, valeur, unite]) => (unite === "rem" ? Number(valeur) * 16 : Number(valeur)) > 4)
        .map(([trouve]) => `${chemin} → ${trouve}`)
    );
    expect(derives).toEqual([]);
  });

  it("réserve l'ombre à la couche posée au-dessus du contenu", () => {
    expect(BLOC_THEME).toMatch(/--shadow-couche:/);
    expect(BLOC_THEME).not.toMatch(/--shadow-(card|glow):/);
    expect(SOURCES.filter(([, code]) => /\bshadow-(card|glow)\b/.test(code))).toEqual([]);
  });

  it("suit la hiérarchie typographique de la page 7 (aucun titre au-dessus de 48 px)", () => {
    const titres = [...BLOC_THEME.matchAll(/--text-(display|hero|h1|h2|h2b|h3):\s*([^;]+);/g)];
    expect(titres.length).toBe(6);

    for (const [, nom, valeur] of titres) {
      const maximums = [...valeur.matchAll(/(\d+(?:\.\d+)?)rem/g)].map(
        ([, taille]) => Number(taille) * 16
      );
      expect(Math.max(...maximums), `--text-${nom} dépasse 48 px`).toBeLessThanOrEqual(48);
    }

    // Corps de texte : 16 px sur une interligne de 25 px (1,5625).
    expect(BLOC_THEME).toMatch(/--text-body:\s*1rem;/);
    expect(BLOC_THEME).toMatch(/--text-body--line-height:\s*1\.5625;/);
    // Libellé technique : 12 px en capitales.
    expect(BLOC_THEME).toMatch(/--text-mono-xs:\s*0\.75rem;/);
  });
});

describe("Charte — verrou de marque et kit fourni", () => {
  const FICHIERS_MARQUE = [
    "bloc.svg",
    "bloc-clair.svg",
    "bloc-compact.svg",
    "bloc-compact-clair.svg",
    "nom.svg",
    "nom-clair.svg",
    "signature.svg",
    "icone.svg",
  ];

  it("sert les planches du kit, et elles seules, depuis public/brand", () => {
    for (const nom of FICHIERS_MARQUE) {
      expect(existsSync(path.join(DOSSIER_MARQUE, nom)), `/brand/${nom} absent`).toBe(true);
    }
  });

  it("ne laisse aucun script dans un SVG servi par notre domaine", () => {
    // Ces fichiers sont écrits par `scripts/generer-marque.mjs` depuis le kit du
    // client : un SVG qui embarquerait du code sort du cadre « logo vectoriel ».
    for (const nom of readdirSync(DOSSIER_MARQUE)) {
      if (!nom.endsWith(".svg")) continue;
      const contenu = readFileSync(path.join(DOSSIER_MARQUE, nom), "utf8");
      expect(contenu, `${nom} contient un exécutable`).not.toMatch(
        /<script|onload\s*=|javascript:/i
      );
    }
  });

  it("conserve les proportions du kit à chaque rendu du verrou", () => {
    const verrou = readFileSync(
      path.join(RACINE_SRC, "frontend", "components", "brand", "verrou-marque.tsx"),
      "utf8"
    );

    // Chaque chemin référencé par le composant existe sur le disque, et sa
    // proportion rendue est celle du `viewBox` du kit : un logo étiré est la
    // première faute que le client remarque.
    const chemins = [...verrou.matchAll(/"(\/brand\/[^"]+\.svg)"/g)].map(([, src]) => src);
    expect(chemins.length).toBeGreaterThan(0);
    for (const src of new Set(chemins)) {
      const fichier = readFileSync(path.join(RACINE_PROJET, "public", src), "utf8");
      const [, , largeurVue, hauteurVue] = fichier
        .match(/viewBox="([^"]+)"/)![1]
        .trim()
        .split(/\s+/)
        .map(Number);
      expect(largeurVue / hauteurVue).toBeCloseTo(RATIOS_ATTENDUS[src], 1);
    }
  });

  it("écrit la baseline et la ligne d'activités à un seul endroit", () => {
    const site = readFileSync(path.join(RACINE_SRC, "shared", "constants", "site.ts"), "utf8");
    expect(site).toContain("Penser juste. Bâtir solide.");
    expect(site).toContain("Architecture & aménagement");
    expect(site).toContain("Structure & réalisation");

    // Aucun composant ne recopie la baseline : elle viendrait contredire le
    // fichier de marque à la première évolution.
    const copies = SOURCES.filter(
      ([chemin, code]) => !chemin.includes("constants/site.ts") && /Penser juste/.test(code)
    ).map(([chemin]) => chemin);
    expect(copies).toEqual([]);
  });

  it("ne réutilise aucun chemin de l'ancienne marque", () => {
    const perimees = ["monogramme", "branding/", "variantes-logo", "tampons-ingenieur"];
    const references = SOURCES.filter(([, code]) =>
      perimees.some((chemin) => code.includes(chemin))
    ).map(([chemin]) => chemin);
    expect(references).toEqual([]);
  });
});

describe("Charte — mise en page", () => {
  it("ne laisse aucune variable CSS en suspens", () => {
    // Une hauteur de bandeau ou un jeton d'espacement écrit à la main et jamais
    // déclaré ne casse pas le build : la propriété tombe et la page se délite
    // silencieusement. Tout `var(--x)` lu dans les sources doit donc avoir un
    // propriétaire dans notre feuille.
    const declarees = new Set([...CSS.matchAll(/(--[a-z0-9-]+)\s*:/g)].map(([, nom]) => nom));
    const orphelines = SOURCES.flatMap(([chemin, code]) =>
      [...code.matchAll(/var\((--[a-z0-9-]+)[),]/g)]
        .map(([, nom]) => nom)
        // Celles-ci appartiennent à Radix, qui les pose sur le conteneur au
        // moment de l'ouverture : notre feuille n'en est pas propriétaire.
        .filter((nom) => !nom.startsWith("--radix-"))
        .filter((nom) => !declarees.has(nom))
        .map((nom) => `${chemin} → ${nom}`)
    );
    expect(orphelines.sort()).toEqual([]);
  });

  it("garde le seuil de compactage sous la hauteur du bandeau", () => {
    const bandeau = Number(CSS.match(/--hauteur-en-tete-bandeau:\s*(\d+)px/)?.[1]);
    const seuil = Number(
      readFileSync(
        path.join(RACINE_SRC, "frontend", "components", "layout", "site-header.tsx"),
        "utf8"
      ).match(/SEUIL_COMPACT = (\d+)/)?.[1]
    );
    expect(bandeau).toBeGreaterThan(0);
    expect(seuil).toBeGreaterThan(0);
    expect(seuil).toBeLessThan(bandeau);
  });
});

/**
 * Proportions attendues, mesurées sur les fichiers du kit elles-mêmes : ce que
 * le composant demande, et donc ce que le rendu doit respecter.
 */
const RATIOS_ATTENDUS: Record<string, number> = {
  "/brand/bloc.svg": 838 / 269.4,
  "/brand/bloc-clair.svg": 838 / 269.4,
  "/brand/bloc-compact.svg": 733.7 / 312.5,
  "/brand/bloc-compact-clair.svg": 733.7 / 312.5,
  "/brand/nom.svg": 733.7 / 183.3,
  "/brand/nom-clair.svg": 733.7 / 183.3,
  "/brand/signature.svg": 109 / 87,
};

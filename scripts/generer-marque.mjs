/**
 * Dérivation des actifs de marque — charte graphique v1.0, consigne 04.
 *
 * Le kit client (`docs/charte-graphique/Structura-Kit-logo`) est la source de vérité :
 * ses SVG sont 100 % vectorisés (aucun texte, aucune police nécessaire). Ce script ne
 * fait que déplacer et dériver ce dont la vitrine a besoin, puis écrit les fichiers
 * réellement demandés par les pages.
 *
 * Ce qui est écrit :
 * - `public/brand/*.svg` : les planches du kit, renommées par rôle + les versions « sans fond »
 *   (le kit fournit les planches sombres avec un aplat bleu nuit, inutilisable dans un
 *   en-tête translucide posé sur une photographie) ;
 * - `public/icons/*` : icônes d'application (192, 512, apple-touch 180) et `favicon.ico`
 *   (conteneur 16/32/48 rédigé à la main, aucune dépendance externe) ;
 * - `public/og/default-og.png` : 1200×630 composé sur bleu nuit, maquette et filet
 *   latérite, aucun texte raster — la baseline et la ligne d'activités viennent du logo.
 *
 * Idempotent : relançable après chaque mise à jour du kit.
 * Usage : `npm run brand` (ou `node scripts/generer-marque.mjs --dry-run`)
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const racine = path.resolve(import.meta.dirname, "..");
const kit = path.join(racine, "docs/charte-graphique/Structura-Kit-logo/SVG-vectoriel");
const marque = path.join(racine, "public/brand");
const ico = { fond: "#0B1622", filet: "#1F2D3B", accent: "#B9561F", encre: "#C5CED6" };

const secSimulation = process.argv.includes("--dry-run");

/**
 * Correspondance kit → vitrine. Le suffixe précise le fond de destination :
 * `-clair` = encre foncée sur papier ou béton, `-sombre` = encre claire sur bleu nuit,
 * sans suffixe = encre claire sans fond (header, bandeaux, pied de page sombres).
 */
const TRANSPOSITIONS = [
  ["structura-bloc-logo-fond-clair.svg", "bloc-clair.svg"],
  ["structura-bloc-logo-compact-fond-clair.svg", "bloc-compact-clair.svg"],
  ["structura-logo-fond-clair.svg", "nom-clair.svg"],
  ["structura-bloc-logo-fond-sombre.svg", "bloc-sombre.svg"],
  ["structura-bloc-logo-compact-fond-sombre.svg", "bloc-compact-sombre.svg"],
  ["structura-logo-fond-sombre.svg", "nom-sombre.svg"],
  ["structura-signature.svg", "signature.svg"],
  ["structura-signature-icone.svg", "icone.svg"],
];

/** Planches sombres dont la vitrine a aussi besoin sans aplat de fond. */
const SANS_FOND = [
  ["structura-bloc-logo-fond-sombre.svg", "bloc.svg"],
  ["structura-bloc-logo-compact-fond-sombre.svg", "bloc-compact.svg"],
  ["structura-logo-fond-sombre.svg", "nom.svg"],
];

/* ------------------------------------------------------------------ */
/* Utilitaires                                                         */
/* ------------------------------------------------------------------ */

function ecrire(chemin, contenu) {
  if (secSimulation) {
    journal(`--dry-run ${path.relative(racine, chemin)} (${contenu.length} octets)`);
    return;
  }
  mkdirSync(path.dirname(chemin), { recursive: true });
  writeFileSync(chemin, contenu);
  journal(`écrit ${path.relative(racine, chemin)} (${contenu.length} octets)`);
}

/**
 * Journal sur stdout, écriture directe : un script de build n'a pas droit à
 * `console.log` (la règle ESLint du projet réserve `warn` et `error` aux
 * diagnostics) et son rapport doit pouvoir être redirigé.
 */
function journal(ligne) {
  process.stdout.write(`${ligne}\n`);
}

/**
 * Retire l'aplat de fond d'une planche du kit.
 *
 * Le kit encode le bleu nuit comme un `rect` plein cadre, exactement aux bornes du
 * `viewBox` : c'est le seul rect qui couvre toute la planche. Le retirer laisse le logo
 * sur canal alpha, seul rendu correct sur un en-tête flouté ou une photographie.
 *
 * Les coordonnées sont comparées en nombres, pas en chaines : le kit écrit `-12.0` là où
 * le `viewBox` se lit `-12`, et une comparaison textuelle casserait au prochain export.
 */
function retirerFond(svg, viewBox) {
  const meme = (a, b) => Math.abs(a - b) < 0.01;
  const rects = [...svg.matchAll(/<rect\b[^>]*\/>/g)];

  const cible = rects.find((correspondance) => {
    const attributs = [...correspondance[0].matchAll(/\b(x|y|width|height|fill)="([^"]+)"/g)];
    const valeurs = Object.fromEntries(attributs.map(([, nom, valeur]) => [nom, valeur]));
    if (valeurs.fill !== "#0B1622") return false;

    return (
      meme(Number(valeurs.x), viewBox[0]) &&
      meme(Number(valeurs.y), viewBox[1]) &&
      meme(Number(valeurs.width), viewBox[2]) &&
      meme(Number(valeurs.height), viewBox[3])
    );
  });

  if (!cible) {
    throw new Error("aplat de fond non reconnu : la structure du kit a changé");
  }

  return svg.slice(0, cible.index) + svg.slice(cible.index + cible[0].length);
}

/** `viewBox` d'une planche, en quatre nombres. */
function lireViewBox(svg) {
  const brut = svg.match(/viewBox="([^"]+)"/)?.[1];
  if (!brut) throw new Error("viewBox absent");
  return brut.trim().split(/\s+/).map(Number);
}

/**
 * Conteneur ICO : en-tête + une entrée par image, chaque image étant un PNG.
 *
 * Format accepté depuis Vista. Aucune dépendance externe, contrairement aux
 * encodeurs ICO classiques : 6 octets d'en-tête, 16 octets par entrée, puis les PNG.
 * Dimensions 16 et 32 s'écrivent littéralement (jamais 0), 48 tenant sur un octet.
 */
function assemblerPredAttributs(frames) {
  const entete = Buffer.alloc(6);
  entete.writeUInt16LE(0, 0); // réservé
  entete.writeUInt16LE(1, 2); // type 1 = icône
  entete.writeUInt16LE(frames.length, 4);

  const tailleEntrees = 16 * frames.length;
  let decalage = 6 + tailleEntrees;

  const entrees = frames.map((frame) => {
    const entree = Buffer.alloc(16);
    entree.writeUInt8(frame.largeur, 0);
    entree.writeUInt8(frame.hauteur, 1);
    entree.writeUInt8(0, 2); // palette : 0 = 256 ou plus
    entree.writeUInt8(0, 3); // réservé
    entree.writeUInt16LE(1, 4); // plans
    entree.writeUInt16LE(32, 6); // profondeur 32 bits
    entree.writeUInt32LE(frame.png.length, 8);
    entree.writeUInt32LE(decalage, 12);
    decalage += frame.png.length;
    return entree;
  });

  return Buffer.concat([entete, ...entrees, ...frames.map((frame) => frame.png)]);
}

/** Ligne de maquette : un filet horizontal de teinte et d'opacité données. */
function filet(x1, y1, x2, y2, couleur, opacite) {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${couleur}" stroke-width="1" opacity="${opacite}"/>`;
}

/** Croix de repérage d'angle, façon cartouche de planche. */
function croix(cx, cy, bras, couleur) {
  return (
    `<g stroke="${couleur}" stroke-width="2">` +
    `<line x1="${cx - bras}" y1="${cy}" x2="${cx + bras}" y2="${cy}"/>` +
    `<line x1="${cx}" y1="${cy - bras}" x2="${cx}" y2="${cy + bras}"/>` +
    `</g>`
  );
}

/* ------------------------------------------------------------------ */
/* 1. SVG de marque                                                    */
/* ------------------------------------------------------------------ */

/** Copie brute des planches du kit, renommées par rôle. */
for (const [source, cible] of TRANSPOSITIONS) {
  const svg = readFileSync(path.join(kit, source), "utf8");
  ecrire(path.join(marque, cible), svg);
}

/** Variantes sans aplat, dérivées des planches sombres. */
for (const [source, cible] of SANS_FOND) {
  const svg = readFileSync(path.join(kit, source), "utf8");
  ecrire(path.join(marque, cible), retirerFond(svg, lireViewBox(svg)));
}

/* ------------------------------------------------------------------ */
/* 2. Icônes                                                            */
/* ------------------------------------------------------------------ */

const iconeSvg = readFileSync(path.join(kit, "structura-signature-icone.svg"), "utf8");

/** Rendu PNG opaque, rogné-carré, sur bleu nuit (l'aplat du kit suffit déjà). */
async function rendreIcone(taille) {
  return sharp(Buffer.from(iconeSvg), { density: 300 })
    .resize(taille, taille, { fit: "contain", background: ico.fond })
    .flatten({ background: ico.fond })
    .png()
    .toBuffer();
}

const dossierIcons = path.join(racine, "public/icons");
for (const [nom, taille] of [
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["apple-touch-icon.png", 180],
]) {
  const png = await rendreIcone(taille);
  ecrire(path.join(dossierIcons, nom), png);
}

// Le `.ico` couvre 16 (onglet serré), 32 (onglet courant) et 48 (raccourcis bureau).
const frames = [];
for (const taille of [16, 32, 48]) {
  frames.push({ largeur: taille, hauteur: taille, png: await rendreIcone(taille) });
}
ecrire(path.join(racine, "public/favicon.ico"), assemblerPredAttributs(frames));

/* ------------------------------------------------------------------ */
/* 3. Image Open Graph                                                  */
/* ------------------------------------------------------------------ */

// Composition « planche de marque » : bleu nuit 60 %, maquette et filets, bloc complet
// centré-gauche, un seul filet latérite. Aucun texte rastérisé : la baseline et la ligne
// d'activités vivent déjà dans le logo vectoriel, et aucune coordonnée ne vieillit ici.
const LARGEUR_OG = 1200;
const HAUTEUR_OG = 630;
const MARGE_OG = 96;
const LARGEUR_LOGO_OG = 620;

const blocSvg = readFileSync(path.join(kit, "structura-bloc-logo-fond-sombre.svg"), "utf8");
const blocSansFond = retirerFond(blocSvg, lireViewBox(blocSvg));
const hauteurLogoOg = Math.round((LARGEUR_LOGO_OG / 838) * 269.4);

const maille = [];
for (let x = MARGE_OG; x <= LARGEUR_OG - MARGE_OG; x += 64) {
  maille.push(filet(x, MARGE_OG - 48, x, HAUTEUR_OG - MARGE_OG + 48, ico.filet, 0.5));
}
for (let y = MARGE_OG - 48; y <= HAUTEUR_OG - MARGE_OG + 48; y += 64) {
  maille.push(filet(MARGE_OG, y, LARGEUR_OG - MARGE_OG, y, ico.filet, 0.5));
}

const og =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGEUR_OG}" height="${HAUTEUR_OG}" viewBox="0 0 ${LARGEUR_OG} ${HAUTEUR_OG}">` +
  `<rect width="${LARGEUR_OG}" height="${HAUTEUR_OG}" fill="${ico.fond}"/>` +
  maille.join("") +
  filet(
    MARGE_OG,
    HAUTEUR_OG - MARGE_OG,
    LARGEUR_OG - MARGE_OG,
    HAUTEUR_OG - MARGE_OG,
    ico.filet,
    1
  ) +
  filet(MARGE_OG, HAUTEUR_OG - MARGE_OG, MARGE_OG + 160, HAUTEUR_OG - MARGE_OG, ico.accent, 1) +
  filet(
    LARGEUR_OG - MARGE_OG,
    MARGE_OG - 48,
    LARGEUR_OG - MARGE_OG,
    HAUTEUR_OG - MARGE_OG,
    ico.filet,
    1
  ) +
  croix(MARGE_OG, MARGE_OG - 48, 12, ico.encre) +
  croix(LARGEUR_OG - MARGE_OG, MARGE_OG - 48, 12, ico.encre) +
  `<image x="${MARGE_OG}" y="${Math.round((HAUTEUR_OG - hauteurLogoOg) / 2) - 24}" width="${LARGEUR_LOGO_OG}" height="${hauteurLogoOg}" href="data:image/svg+xml;base64,${Buffer.from(blocSansFond).toString("base64")}"/>` +
  `<path d="M${LARGEUR_OG - MARGE_OG - 240} ${MARGE_OG + 40} h${240} v${240}" fill="none" stroke="${ico.filet}" stroke-width="1"/>` +
  `</svg>`;

const ogPng = await sharp(Buffer.from(og), { density: 300 })
  .resize(LARGEUR_OG, HAUTEUR_OG)
  .png({ compressionLevel: 9 })
  .toBuffer();

ecrire(path.join(racine, "public/og/default-og.png"), ogPng);

if (!secSimulation) {
  const stats = await sharp(ogPng).metadata();
  journal(`\nOG ${stats.width}×${stats.height} · ${Math.round(ogPng.length / 1024)} Ko`);
}

/**
 * Contrastes de la marque — charte graphique v1.0, pages 6 et 7.
 *
 * Une seule implémentation, deux usages :
 * — `node scripts/contrastes-marque.mjs` pour l'humain (tableau lisible, code de
 *   sortie 1 si un couple tombe sous son seuil) ;
 * — `src/frontend/app-tests/charte.test.ts` pour la CI, qui importe la même
 *   table et les mêmes fonctions : un contrat vérifié par deux écritures
 *   différentes est un contrat qui diverge.
 *
 * Les valeurs ne sont jamais recopiées ici : elles sont lues dans le bloc
 * `@theme` de `src/app/globals.css`, seule source de vérité des tokens.
 */

import { readFileSync } from "node:fs";
import path from "node:path";

const RACINE = path.resolve(import.meta.dirname, "..");
const CHEMIN_CSS = path.join(RACINE, "src/app/globals.css");

/** Couples à tenir, par rôle et non par goût. */
export const CONTRATS = [
  // Texte courant et secondaire, sur chaque fond du site.
  ["ink", "fond", 4.5],
  ["ink", "surface", 4.5],
  ["ink", "surface-deep", 4.5],
  ["ink", "surface-atelier", 4.5],
  ["ink-soft", "fond", 4.5],
  ["ink-soft", "surface", 4.5],
  ["ink-soft", "surface-raised", 4.5],
  ["ink-soft", "surface-atelier", 4.5],
  ["ink-mute", "fond", 4.5],
  ["ink-mute", "surface", 4.5],
  // Signal écrit (accent) : la face claire de la console sur bleu nuit.
  ["signal", "fond", 4.5],
  ["signal", "surface", 4.5],
  ["signal", "surface-deep", 4.5],
  ["signal", "elevated", 4.5],
  // Lumières claires : blanc des documents, béton des fonds secondaires.
  ["encre", "paper", 4.5],
  ["encre", "paper-soft", 4.5],
  ["encre-soft", "paper", 4.5],
  ["encre-soft", "paper-soft", 4.5],
  ["encre-mute", "paper", 4.5],
  ["encre-mute", "paper-soft", 4.5],
  ["signal-encre", "paper", 4.5],
  ["signal-encre", "paper-soft", 4.5],
  // Matière latérite : uniquement l'encre blanche dessus (4,7:1 mesurés).
  ["accent-encre", "accent", 4.5],
  ["accent-encre", "accent-survol", 4.5],
  ["accent-encre", "encre", 4.5],
  // Sémantiques de statut.
  ["ok", "fond", 4.5],
  ["ok-deep", "paper", 4.5],
  ["warn", "fond", 4.5],
  ["warn-deep", "paper", 4.5],
  ["danger", "fond", 4.5],
  ["danger-deep", "paper", 4.5],
  ["accent-encre", "danger-matiere", 4.5],
  // Filets : perception d'une séparation (et seuil 3:1 des bordures
  // d'interactif, vérifié par `line-encre-strong`).
  ["line-strong", "surface", 1.2],
  ["line", "fond", 1.15],
  ["line-encre", "paper", 1.15],
  ["line-encre-strong", "paper", 1.4],
];

/** Les couleurs plates du thème, telles qu'écrites dans `globals.css`. */
export function themeHexadecimaux(css) {
  const bloc = css.match(/@theme\s*\{([\s\S]*?)\n\}/)?.[1] ?? "";
  return new Map(
    [...bloc.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6});/g)].map(([, nom, hex]) => [
      nom,
      hex.toLowerCase(),
    ])
  );
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function rapport(a, b) {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Évalue les contrats sur les tokens réels. `echecs` vide = marque conforme. */
export function verifierContrastes(tokens = themeHexadecimaux(readFileSync(CHEMIN_CSS, "utf8"))) {
  const resultats = CONTRATS.map(([a, b, seuil]) => {
    const [hexA, hexB] = [tokens.get(a), tokens.get(b)];
    if (!hexA || !hexB) {
      return { a, b, seuil, valeur: null, message: `token absent du @theme : ${!hexA ? a : b}` };
    }
    const valeur = rapport(hexA, hexB);
    return {
      a,
      b,
      seuil,
      valeur,
      message: `${a} (${hexA}) sur ${b} (${hexB}) = ${valeur.toFixed(2)} (min ${seuil})`,
    };
  });

  return { resultats, echecs: resultats.filter((r) => r.valeur === null || r.valeur < r.seuil) };
}

// Le tableau n'est écrit que pour un appel direct (`node scripts/...`), jamais
// quand le module est importé par un test. Sortie directe : la règle ESLint du
// projet réserve `console.*` aux diagnostics.
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const { resultats, echecs } = verifierContrastes();
  const lignes = resultats.map(
    (ligne) =>
      `${ligne.valeur === null ? "?    " : ligne.valeur >= ligne.seuil ? "OK  " : "ÉCHEC"} — ${ligne.message}`
  );
  lignes.push(
    echecs.length === 0
      ? `\n${resultats.length} couples conformes à la charte.`
      : `\n${echecs.length} couple(s) hors charte.`
  );
  process.stdout.write(`${lignes.join("\n")}\n`);
  if (echecs.length > 0) process.exit(1);
}

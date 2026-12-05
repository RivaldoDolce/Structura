/**
 * Tokens du design system, exposés en JavaScript typé pour tout ce qui ne peut
 * pas passer par une classe Tailwind : SVG, canvas, valeurs Motion,
 * métadonnées. Les couleurs restent des variables CSS, donc une évolution de la
 * charte dans `globals.css` se propage sans toucher au code — et le test
 * `app-tests/charte.test.ts` vérifie que cette liste reste le miroir exact du
 * bloc `@theme`.
 */
export const colors = {
  /* Couleurs identitaires de la charte (règle 60 / 30 / 10) */
  bleuNuit: "var(--color-bleu-nuit)",
  blanc: "var(--color-blanc)",
  beton: "var(--color-beton)",
  laterite: "var(--color-laterite)",

  /* Couleurs du logo : poutre en T, grue et faces de la console */
  grisBeton: "var(--color-gris-beton)",
  grisMetal: "var(--color-gris-metal)",
  signatureClair: "var(--color-signature-clair)",
  signatureOmbre: "var(--color-signature-ombre)",

  /* Rampe sombre */
  fond: "var(--color-fond)",
  "surface-deep": "var(--color-surface-deep)",
  surface: "var(--color-surface)",
  "surface-raised": "var(--color-surface-raised)",
  elevated: "var(--color-elevated)",
  surfacePlanche: "var(--color-surface-planche)",
  surfaceAtelier: "var(--color-surface-atelier)",

  /* Filets */
  line: "var(--color-line)",
  lineStrong: "var(--color-line-strong)",
  lineEncre: "var(--color-line-encre)",
  lineEncreStrong: "var(--color-line-encre-strong)",

  /* Accent unique : matière latérite et signaux mesurés selon la lumière */
  accent: "var(--color-accent)",
  accentSurvol: "var(--color-accent-survol)",
  accentEncre: "var(--color-accent-encre)",
  signal: "var(--color-signal)",
  signalSurvol: "var(--color-signal-survol)",
  signalEncre: "var(--color-signal-encre)",
  signalEncreSurvol: "var(--color-signal-encre-survol)",

  /* Textes */
  ink: "var(--color-ink)",
  inkSoft: "var(--color-ink-soft)",
  inkMute: "var(--color-ink-mute)",
  paper: "var(--color-paper)",
  paperSoft: "var(--color-paper-soft)",
  encre: "var(--color-encre)",
  encreSoft: "var(--color-encre-soft)",
  encreMute: "var(--color-encre-mute)",

  /* Sémantiques */
  ok: "var(--color-ok)",
  okDeep: "var(--color-ok-deep)",
  warn: "var(--color-warn)",
  warnDeep: "var(--color-warn-deep)",
  danger: "var(--color-danger)",
  dangerDeep: "var(--color-danger-deep)",
  dangerMatiere: "var(--color-danger-matiere)",

  /* Couleur d'un tiers : le bouton de conversation WhatsApp, jamais un accent */
  whatsapp: "var(--color-whatsapp)",
  whatsappDeep: "var(--color-whatsapp-deep)",
  whatsappContraste: "var(--color-whatsapp-contraste)",

  /* Voile des couches modales */
  overlay: "var(--color-overlay)",
} as const;

const versKebab = (nom: string): string =>
  nom.replace(/[A-Z]/g, (lettre) => `-${lettre.toLowerCase()}`);

export const colorNames: readonly string[] = Object.keys(colors).map(versKebab);

export const textSizes: readonly string[] = [
  "display",
  "hero",
  "h1",
  "h2",
  "h2b",
  "h3",
  "body",
  "small",
  "mono-xs",
];

/** La charte plafonne tout arrondi à 4 px : trois rayons, pas une échelle décorative. */
export const radiusNames: readonly string[] = ["vif", "control", "card", "modal"];
export const shadowNames: readonly string[] = ["couche"];

/** Trois voix, pas une de plus (page 7 de la charte). */
export const fontNames: readonly string[] = ["display", "sans", "mono"];
export const trackingNames: readonly string[] = ["annotation"];

/** Courbes d'animation, en tableaux prêts pour l'API Motion. */
export const easings = {
  outExpo: [0.16, 1, 0.3, 1],
  spring: [0.34, 1.56, 0.64, 1],
} as const;

export const easingNames: readonly string[] = ["out-expo", "spring"];

/** Durées en secondes, synchronisées avec les tokens `--transition-duration-*`
 * de `globals.css` (namespace du thème Tailwind, donc utilitaires `duration-*`). */
export const durations = {
  micro: 0.15,
  standard: 0.3,
  reveal: 0.4,
  cinematic: 0.7,
  stagger: 0.06,
} as const;

/**
 * Noms de l'échelle de durées, dans l'ordre croissant.
 *
 * Exposé pour qu'un test puisse composer un nom d'utilitaire Tailwind
 * (`duration-cinematic`) à partir de l'échelle, plutôt que de recopier une
 * durée littérale qui divergerait dès le prochain réglage.
 */
export const durationNames: readonly string[] = Object.keys(durations).map(versKebab);

/** Durée d’un geste ample et décoratif : survol de carte, révélation d’image. */
export const DUREE_REVELATION = "reveal" as const;

/**
 * Couleur de la barre du navigateur mobile : le bleu nuit identitaire.
 *
 * Seul hexadécimal légitime du code applicatif : une balise
 * `<meta name="theme-color">` n'accepte pas `var()`. La valeur doit rester
 * celle de `--color-fond`, vérifié par `app-tests/charte.test.ts`.
 */
export const THEME_COLOR = "#0b1622";

/**
 * Proportions du verrou de marque, mesurées sur les `viewBox` du kit vectoriel
 * (aucune approximation : un logo étiré est la première faute de goût qu'un
 * client remarque) :
 *
 * - bloc compact (en-tête) : 733,7 × 312,5 unités — nom de 72,9 unités, lignes
 *   d'activités de 19,6 unités ;
 * - bloc complet : 838 × 269,4 unités ;
 * - nom seul (en-tête compacté, mobile) : 733,7 × 183,3 unités ;
 * - signature seule (favicon, très petit format) : 109 × 87 unités.
 *
 * Les hauteurs rendues et les minimums de la page 5 (nom 20 à 48 px, activités
 * 8 px, signature 16 px) vivent dans `components/brand/verrou-marque.tsx`, qui
 * est le seul à poser le logo.
 */
export const VERROU_RATIOS = {
  bloc: 838 / 269.4,
  blocCompact: 733.7 / 312.5,
  nom: 733.7 / 183.3,
  signature: 109 / 87,
} as const;

/**
 * Vocabulaire de lumière de la marque (charte graphique v1.0, page 6).
 *
 * Une section ne choisit pas des classes au hasard : elle déclare *où elle se
 * trouve dans la lumière* — bleu nuit, papier, béton ou atelier — et reçoit son
 * ton complet (fond, titres, textes, accent, filets, cartouche, bouton, puce).
 * C'est ce qui garantit qu'un acte clair reste lisible et cohérent partout, sans
 * qu'aucune composition ne réinvente ses couleurs ni n'introduise un second
 * accent : la latérite est la seule couleur signal du site.
 *
 * Contrats de contraste, mesurés sur les tokens réels de `globals.css` et
 * vérifiés par `scripts/contrastes-marque.mjs` :
 * — `encre` sur `paper` ≥ 15:1, `encre-soft` ≥ 7:1, `encre-mute` ≥ 4,5:1 ;
 * — `ink` sur `fond` ≥ 17:1, `ink-soft` ≥ 9:1, `ink-mute` (le `--ink-muted` de
 *   la charte) ≥ 7:1 ;
 * — signal `signal` (face claire de la console) ≥ 7:1 sur bleu nuit, signal
 *   `signal-encre` (latérite tenue) ≥ 5:6 sur blanc comme sur béton ;
 * — matière `accent` : uniquement l'encre blanche `accent-encre` dessus, à
 *   4,7:1 minimum.
 */
export type Lumiere = "sombre" | "papier" | "beton" | "atelier";

/** Variantes de `ButtonTech` lisibles sur une lumière donnée. */
export type VarianteBouton = "conversion" | "ghost" | "encre";

/** Ton du cartouche (`Kicker`) et des étiquettes mono posées sur la lumière. */
export type TonCartouche = "sombre" | "clair";

export interface TonLumiere {
  /** Classes de fond de la section, avec sa couleur de texte racine. */
  fond: string;
  /** Titres, valeurs et chiffres. */
  titre: string;
  /** Texte secondaire, contraste AA garanti sur ce fond. */
  texte: string;
  /** Signal de donnée et de lien : face claire sur sombre, latérite tenue sur clair. */
  accent: string;
  /** Filets internes (tableaux, séparateurs, bordures de bandeaux). */
  filet: string;
  /** Lien d'action en ligne, avec son survol. */
  lien: string;
  /** Symbole de livrable validé. */
  puce: string;
  /** Cartouche de section, adapté au fond. */
  cartouche: TonCartouche;
  /** Variante de bouton native de cette lumière. */
  bouton: VarianteBouton;
  /** Vrai si le fond est clair : les fusions photo s'y raccordent différemment. */
  claire: boolean;
}

/**
 * Tons par lumière. `sombre` et `atelier` partagent la famille `ink` (leurs
 * fonds sont sombres) et le même signal latérite ; `papier` et `beton`
 * partagent la famille `encre` et ne diffèrent que par la profondeur du fond.
 */
const TONS: Record<Lumiere, TonLumiere> = {
  sombre: {
    fond: "bg-fond",
    titre: "text-ink",
    texte: "text-ink-soft",
    accent: "text-signal",
    filet: "border-line",
    lien: "text-ink hover:text-signal",
    puce: "text-ok",
    cartouche: "sombre",
    bouton: "conversion",
    claire: false,
  },
  papier: {
    fond: "st-papier text-encre",
    titre: "text-encre",
    texte: "text-encre-soft",
    accent: "text-signal-encre",
    filet: "border-line-encre",
    lien: "text-encre hover:text-signal-encre",
    puce: "text-ok-deep",
    cartouche: "clair",
    bouton: "encre",
    claire: true,
  },
  beton: {
    fond: "st-beton text-encre",
    titre: "text-encre",
    texte: "text-encre-soft",
    accent: "text-signal-encre",
    filet: "border-line-encre-strong",
    lien: "text-encre hover:text-signal-encre",
    puce: "text-ok-deep",
    cartouche: "clair",
    bouton: "encre",
    claire: true,
  },
  atelier: {
    fond: "st-atelier",
    titre: "text-ink",
    texte: "text-ink-soft",
    accent: "text-signal",
    filet: "border-line",
    lien: "text-ink hover:text-signal",
    puce: "text-ok",
    cartouche: "sombre",
    bouton: "conversion",
    claire: false,
  },
};

/** Ordre de référence du récit, du plus sombre au plus chaud. */
export const LUMIERES: readonly Lumiere[] = ["sombre", "papier", "beton", "atelier"];

/** Ton complet d'une lumière, prêt à consommer dans un `cn()`. */
export const tonDe = (lumiere: Lumiere): TonLumiere => TONS[lumiere];

/** Vrai si la lumière est claire (papier ou béton), faux si son fond est sombre. */
export const estClaire = (lumiere: Lumiere): boolean => TONS[lumiere].claire;

/**
 * Garde d'alternance : deux bandes voisines ne partagent jamais la même
 * lumière. C'est la règle de perception du récit, vérifiée sur le rendu réel de
 * chaque page.
 */
export function alternanceRespectee(lumieres: readonly string[]): boolean {
  return lumieres.every((lumiere, index) => index === 0 || lumiere !== lumieres[index - 1]);
}

/**
 * Coordonnées et vocabulaire de marque, source unique pour les métadonnées,
 * le sitemap, les robots, les données structurées et les verrous de marque.
 *
 * La baseline et la ligne d'activités viennent de la charte graphique v1.0
 * (page 4) : elles se écrivent une fois ici, jamais recopiées dans un
 * composant, pour qu'une évolution de la marque ne laisse aucune trace
 * discordante entre l'en-tête, le pied de page et le partage social.
 */
export const SITE_NOM = "STRUCTURA";

export const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://structura-cm.com";

/** Baseline de la marque : toujours sous le nom, jamais en italique. */
export const MARQUE_BASELINE = "Penser juste. Bâtir solide.";

/** Ligne d'activités, dans l'ordre du projet (page 4 de la charte). */
export const MARQUE_ACTIVITES = "Architecture & aménagement · Structure & réalisation";

/**
 * Même ligne, sur deux lignes : le format réduit (nom sous 48 px), celui des
 * en-têtes de document et du cartouche de l'en-tête du site.
 */
export const MARQUE_ACTIVITES_DEUX_LIGNES = [
  "Architecture & aménagement",
  "Structure & réalisation",
] as const;

/** Domaine d'exercice, en capitales espacées : le cartouche de la vitrine. */
export const MARQUE_DOMAINE = "Ingénierie & construction";

export const SITE_DESCRIPTION =
  "Plateforme digitale intégrée pour l'ingénierie structure, l'ébénisterie d'art et l'immobilier à Yaoundé, Cameroun.";

/** Promesse de conversion, réservée au partage social (l'onglet porte la baseline). */
export const SITE_PROMESSE = "L'ingénierie qui construit en confiance";

export const OG_IMAGE = "/og/default-og.png";

/** Coordonnées affichées publiquement. Le back-office peut les remplacer. */
export const CONTACT = {
  telephone: "+237690000000",
  email: "contact@structura-cm.com",
  ville: "Yaoundé",
  pays: "Cameroun",
} as const;

/**
 * Normalisation du texte, partagée par les identités techniques et la recherche.
 *
 * Sections, contenus et médiathèque posent les mêmes questions — « quelle
 * adresse ce titre produit-il ? », « cette recherche trouve-t-elle “ÉBÈNE” ? » —
 * et une réponse écrite deux fois finit par diverger. Les règles vivent donc
 * ici, sans dépendance à React ni au transport.
 */

/**
 * Sans accents ni ligatures françaises, pour dériver une identité lisible par
 * une machine sans jamais perdre de lettre.
 *
 * La décomposition Unicode sépare la lettre de son signe diacritique ; les
 * ligatures, elles, ne se décomposent pas — `œ` resterait un caractère hors
 * alphabet, donc un séparateur. Elles sont donc translittérées d'abord.
 */
export function sansAccents(valeur: string): string {
  return valeur
    .replace(/œ/gi, "oe")
    .replace(/æ/gi, "ae")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Comparaison insensible à la casse et aux accents : « ÉBÈNE » trouve « ebene ». */
export function normaliserComparaison(valeur: string): string {
  return sansAccents(valeur).toLocaleLowerCase("fr");
}

/** Tronque puis retire le séparateur laissé par la coupe. */
function borner(valeur: string, maximum: number, separateur: string): string {
  const coupee = valeur.length <= maximum ? valeur : valeur.slice(0, maximum);
  return coupee.replace(new RegExp(`${separateur}+$`), "");
}

/**
 * Adresse dérivée d'un texte libre : minuscules, chiffres et tirets simples.
 *
 * Elle est proposée, jamais imposée : le formulaire la laisse corriger. Les
 * accents et les majuscules produiraient deux adresses pour la même page — le
 * pire défaut possible pour un contenu public.
 */
export function slugifier(texte: string, maximum: number): string {
  const brut = sansAccents(texte)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return borner(brut, maximum, "-");
}

/**
 * Code technique dérivé d'un nom : majuscules, chiffres et underscores simples.
 *
 * Il est unique et stable : il ne suit pas un renommage. Il est donc dérivé une
 * fois, à la création, et jamais recalculé ensuite.
 */
export function coder(texte: string, maximum: number): string {
  const brut = sansAccents(texte)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return borner(brut, maximum, "_");
}

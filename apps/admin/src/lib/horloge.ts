/**
 * Formatage de l'heure locale affichée par la barre supérieure.
 *
 * Écrit à la main plutôt qu'avec `Intl.DateTimeFormat` : selon la version
 * d'ICU embarquée, le format français peut insérer une espace fine avant les
 * separateseparateurs, et deux navigateurs afficheraient alors deux largeurs
 * differentes pour la même minute. La barre a besoin d'une largeur stable,
 * alignée sur sa grille.
 *
 * Précision à la minute : une console de gestion se règle sur les bordées, pas
 * sur les secondes. Afficher `ss` obligerait la barre à se repeindre mille
 * fois par heure pour une information qu'aucun écran ne prend en compte.
 */
export function formaterHeure(date: Date): string {
  const deux = (valeur: number): string => String(valeur).padStart(2, "0");
  return `${deux(date.getHours())}:${deux(date.getMinutes())}`;
}

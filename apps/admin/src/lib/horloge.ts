/**
 * Formatage de l'heure locale affichée par le HUD.
 *
 * Écrit à la main plutôt qu'avec `Intl.DateTimeFormat` : selon la version
 * d'ICU embarquée, le format français peut insérer une espace fine avant les
 * séparateurs, et deux navigateurs afficheraient alors deux largeurs
 * différentes pour la même seconde. Le HUD a besoin d'une largeur stable,
 * alignée sur la grille de la topbar.
 */
export function formaterHeure(date: Date): string {
  const deux = (valeur: number): string => String(valeur).padStart(2, "0");
  return `${deux(date.getHours())}:${deux(date.getMinutes())}:${deux(date.getSeconds())}`;
}

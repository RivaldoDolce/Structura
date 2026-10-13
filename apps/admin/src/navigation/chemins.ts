/**
 * Chemins du back-office.
 *
 * La table de navigation écrit des routes d'écran (`/structure/sections`) ;
 * l'application les monte sous `/admin`. Cette fonction est le seul endroit
 * qui connaît ce préfixe : sans elle, chaque lien aurait sa propre copie de
 * la chaîne, et le jour du sous-domaine privé, dix-huit fautes.
 */
export const CHEMIN_ADMIN = "/admin";

/** Route d'écran → route applicative complète. */
export function cheminAdmin(route: string): string {
  return route === "/" ? CHEMIN_ADMIN : `${CHEMIN_ADMIN}${route}`;
}

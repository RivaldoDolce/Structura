/**
 * Premier problème d'une validation Zod, dans la langue de l'écran.
 *
 * Ce n'est pas un détail de transport à afficher tel quel : les magasins s'en
 * servent comme d'un garde-fou, et l'écran explique la faute champ par champ
 * avant l'envoi. Le message sert donc seulement à la trace et aux tests — mais
 * il doit nommer le champ, sinon il ne se corrige pas.
 *
 * Le type attendu est structurel : `ZodIssue` s'y range sans que ce module
 * dépende de Zod.
 */
export function premierProbleme(
  problemes: readonly { path: PropertyKey[]; message: string }[]
): string {
  const premier = problemes[0];
  if (!premier) {
    return "Saisie invalide.";
  }
  const champ = premier.path.join(".");
  return champ.length > 0 ? `${champ} : ${premier.message}` : premier.message;
}

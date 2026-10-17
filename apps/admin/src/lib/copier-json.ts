/**
 * Copie défensive des DTO.
 *
 * Les DTO sont du JSON : une copie par aller-retour neutralise toute référence
 * résiduelle. Un écran qui recevrait la valeur d'origine pourrait la muter et
 * contaminer silencieusement la source, sans que rien ne le signale.
 */
export function copier<T>(valeur: T): T {
  return JSON.parse(JSON.stringify(valeur)) as T;
}

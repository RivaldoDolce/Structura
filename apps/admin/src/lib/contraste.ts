/**
 * Mesure du contraste WCAG 2.1.
 *
 * L'objectif n'est pas décoratif : `src/styles/__tests__/contraste.test.ts`
 * s'en sert pour relire les couleurs réellement écrites dans `admin.css`
 * et refuser toute palette qui glisserait sous le seuil AA. Une couleur
 * choisie à l'œil, sans mesure, n'est pas une couleur vérifiée.
 */

const MOTIF_HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Luminance relative d'une couleur, selon la formule WCAG (canal après canal). */
function luminance(couleur: string): number {
  const canal = (valeur: number): number => {
    const proportion = valeur / 255;
    return proportion <= 0.039_28 ? proportion / 12.92 : ((proportion + 0.055) / 1.055) ** 2.4;
  };

  const hex = hexNormalise(couleur);
  return (
    0.2126 * canal(parseInt(hex.slice(0, 2), 16)) +
    0.7152 * canal(parseInt(hex.slice(2, 4), 16)) +
    0.0722 * canal(parseInt(hex.slice(4, 6), 16))
  );
}

/**
 * Rapport de contraste entre deux couleurs, de 1:1 (identiques) à 21:1
 * (noir sur blanc). L'ordre n'a aucune importance : seul compte l'écart
 * de luminance, pas le sens de lecture.
 */
export function ratioContraste(couleur1: string, couleur2: string): number {
  const claire = luminance(couleur1);
  const foncee = luminance(couleur2);
  const [laPlusClaire, laPlusFoncee] = claire >= foncee ? [claire, foncee] : [foncee, claire];
  return (laPlusClaire + 0.05) / (laPlusFoncee + 0.05);
}

/** Hexadécimal à six chiffres, forme courte acceptée et normalisée. */
function hexNormalise(couleur: string): string {
  const correspondance = MOTIF_HEX.exec(couleur.trim());
  if (!correspondance?.[1]) {
    throw new Error(`Couleur hexadécimale invalide : ${couleur}`);
  }
  const hex = correspondance[1];
  return hex.length === 3
    ? hex
        .split("")
        .map((caractere) => caractere + caractere)
        .join("")
    : hex;
}

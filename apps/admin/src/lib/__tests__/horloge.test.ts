import { describe, expect, it } from "vitest";

import { formaterHeure } from "../horloge";

/**
 * L'horloge de la barre supérieure affiche l'heure locale de l'opérateur, à la
 * minute. Elle est volontairement indépendante d'`Intl` : selon la plateforme,
 * le format français insère des espaces fines avant les séparateurs, ce qui
 * produirait un rendu différent d'un navigateur à l'autre pour la même minute.
 *
 * La précision est verrouillée ici parce qu'elle a un coût : afficher les
 * secondes obligerait la barre à se repeindre soixante fois par minute pour
 * une information qu'aucun écran ne prend en compte.
 */
describe("formaterHeure", () => {
  it("formate une heure locale en HH:MM", () => {
    expect(formaterHeure(new Date(2026, 9, 31, 8, 5, 9))).toBe("08:05");
  });

  it("conserve les zéros de tête sur chaque segment", () => {
    expect(formaterHeure(new Date(2026, 0, 1, 0, 0, 0))).toBe("00:00");
  });

  it("affiche les heures de l'après-midi en 24 heures", () => {
    expect(formaterHeure(new Date(2026, 0, 1, 17, 42, 3))).toBe("17:42");
  });

  it("ignore les secondes : deux instants de la même minute donnent la même chaîne", () => {
    expect(formaterHeure(new Date(2026, 0, 1, 9, 30, 1))).toBe(
      formaterHeure(new Date(2026, 0, 1, 9, 30, 59))
    );
  });

  it("garde une largeur constante, quelles que soient les valeurs", () => {
    const largeurs = new Set(
      [
        new Date(2026, 0, 1, 0, 0, 0),
        new Date(2026, 0, 1, 9, 9, 0),
        new Date(2026, 0, 1, 23, 59, 0),
      ].map((date) => formaterHeure(date).length)
    );

    expect([...largeurs]).toEqual([5]);
  });
});

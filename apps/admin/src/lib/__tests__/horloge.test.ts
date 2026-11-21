import { describe, expect, it } from "vitest";

import { formaterHeure } from "../horloge";

/**
 * L'horloge du HUD affiche l'heure locale de l'opérateur. Elle est
 * volontairement indépendante d'`Intl` : selon la plateforme, le format
 * français insère des espaces fines avant les séparateurs, ce qui produirait
 * un rendu différent d'un navigateur à l'autre pour la même seconde.
 */
describe("formaterHeure", () => {
  it("formate une heure locale en HH:MM:SS", () => {
    expect(formaterHeure(new Date(2026, 9, 31, 8, 5, 9))).toBe("08:05:09");
  });

  it("conserve les zéros de tête sur chaque segment", () => {
    expect(formaterHeure(new Date(2026, 0, 1, 0, 0, 0))).toBe("00:00:00");
  });

  it("affiche les heures de l'après-midi en 24 heures", () => {
    expect(formaterHeure(new Date(2026, 0, 1, 17, 42, 3))).toBe("17:42:03");
  });
});

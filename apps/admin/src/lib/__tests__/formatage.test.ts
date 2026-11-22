import { describe, expect, it } from "vitest";

import {
  formatFcfa,
  formatNombre,
  formatDate,
  formatDateHeure,
  formatDateRelative,
  initiales,
} from "@/lib/formatage";

/**
 * Les écrans admin affichent des dates et des effectifs en permanence : une
 * valeur absente doit rester lisible (« — »), jamais `null`, `NaN` ni `N/A`.
 * Le format est numérique et figé sur le fuseau de l'entreprise (Cameroun)
 * pour que deux sessions ne rapportent pas deux dates différentes.
 */
describe("formatage admin", () => {
  it("formate une date sur le fuseau de l'entreprise", () => {
    expect(formatDate("2026-09-28T12:00:00.000Z")).toBe("28/09/2026");
    expect(formatDate("2026-01-01T23:30:00.000Z")).toBe("02/01/2026");
  });

  it("remplace une date absente ou illisible par un tiret cadratin", () => {
    expect(formatDate("")).toBe("—");
    expect(formatDate("pas-une-date")).toBe("—");
    expect(formatDate(undefined)).toBe("—");
  });

  it("ajoute l'heure du fuseau de l'entreprise pour les journaux", () => {
    expect(formatDateHeure("2026-09-28T12:00:00.000Z")).toBe("28/09/2026 13:00");
    expect(formatDateHeure("pas-une-date")).toBe("—");
    expect(formatDateHeure(null)).toBe("—");
  });

  it("reformule l'ancienneté en clair, puis retombe sur la date", () => {
    const maintenant = new Date("2026-09-28T12:00:00.000Z");
    const depuisMinutes = (minutes: number): string =>
      new Date(maintenant.getTime() - minutes * 60_000).toISOString();

    expect(formatDateRelative("2026-09-28T11:59:30.000Z", maintenant)).toBe("à l'instant");
    expect(formatDateRelative(depuisMinutes(12), maintenant)).toBe("il y a 12 min");
    expect(formatDateRelative(depuisMinutes(3 * 60), maintenant)).toBe("il y a 3 h");
    expect(formatDateRelative(depuisMinutes(3 * 24 * 60), maintenant)).toBe("il y a 3 j");
    // Au-delà d'une semaine, la date absolue est plus utile qu'un grand nombre.
    expect(formatDateRelative(depuisMinutes(10 * 24 * 60), maintenant)).toBe("18/09/2026");
  });

  it("borne un temps futur à « à l'instant » plutôt que d'afficher un décompte négatif", () => {
    const maintenant = new Date("2026-09-28T12:00:00.000Z");
    expect(formatDateRelative("2026-09-28T12:05:00.000Z", maintenant)).toBe("à l'instant");
  });

  it("rejette une ancienneté illisible plutôt que d'afficher « il y a NaN j »", () => {
    expect(formatDateRelative("hier")).toBe("—");
    expect(formatDateRelative(null)).toBe("—");
  });

  it("groupe les milliers sans notation scientifique", () => {
    expect(formatNombre(0)).toBe("0");
    expect(formatNombre(1250)).toMatch(/^1[\s  ]250$/);
    expect(formatNombre(1_000_000)).toMatch(/^1[\s  ]000[\s  ]000$/);
    expect(formatNombre(12.5)).toMatch(/^12[.,]5$/);
  });

  it("remplace un nombre invalide par un tiret cadratin", () => {
    expect(formatNombre(Number.NaN)).toBe("—");
    expect(formatNombre(Number.POSITIVE_INFINITY)).toBe("—");
  });

  it("écrit un prix en FCFA, groupé et sans décimale", () => {
    expect(formatFcfa(0)).toBe("0 FCFA");
    expect(formatFcfa(4_500_000)).toMatch(/^4[\s  ]500[\s  ]000 FCFA$/);
    expect(formatFcfa(12_000_000)).toMatch(/^12[\s  ]000[\s  ]000 FCFA$/);
  });

  it("refuse un prix négatif ou illisible plutôt que de l'afficher", () => {
    expect(formatFcfa(-1)).toBe("—");
    expect(formatFcfa(Number.NaN)).toBe("—");
    expect(formatFcfa(Number.POSITIVE_INFINITY)).toBe("—");
  });

  it("dérive des initiales lisibles pour l'avatar de profil", () => {
    expect(initiales("Jean-Paul", "Njoya")).toBe("JN");
    expect(initiales("Aïcha", "Belkacem")).toBe("AB");
    expect(initiales("  ", "")).toBe("?");
  });
});

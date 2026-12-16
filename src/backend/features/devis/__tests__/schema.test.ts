import { describe, expect, it } from "vitest";

import { devisRequestSchema } from "../schema";

const VALIDE = {
  type: "INGENIERIE" as const,
  nom: "Awa Ngo Bassong",
  email: "Awa.Bassong@Example.COM",
  telephone: "+237 690 00 00 00",
  description: "Etude structurelle d une villa.",
  superficieM2: 180,
  nbNiveaux: 2,
};

describe("schema de demande de devis", () => {
  it("accepte une demande complete et normalise les contacts", () => {
    const resultat = devisRequestSchema.parse(VALIDE);
    expect(resultat.email).toBe("awa.bassong@example.com");
    expect(resultat.telephone).toBe("+237690000000");
  });

  it("accepte un telephone seul", () => {
    const resultat = devisRequestSchema.parse({
      type: "EBENISTERIE",
      nom: "Jean Mbarga",
      telephone: "690000000",
    });
    expect(resultat.email).toBeUndefined();
    expect(resultat.telephone).toBe("690000000");
  });

  it("refuse une demande sans moyen de contact", () => {
    const resultat = devisRequestSchema.safeParse({ type: "IMMOBILIER", nom: "Jean Mbarga" });
    expect(resultat.success).toBe(false);
  });

  it("refuse les champs inconnus, notamment un role injecte", () => {
    const resultat = devisRequestSchema.safeParse({ ...VALIDE, role: "SUPER_ADMIN" });
    expect(resultat.success).toBe(false);
  });

  it("refuse un type inconnu", () => {
    const resultat = devisRequestSchema.safeParse({ ...VALIDE, type: "GRATUIT" });
    expect(resultat.success).toBe(false);
  });

  it("rejette les sauts de ligne dans le nom", () => {
    expect(devisRequestSchema.safeParse({ ...VALIDE, nom: "Awa\nBassong" }).success).toBe(false);
  });

  it("borne l email avant de valider son format", () => {
    const tropLong = "a".repeat(250) + "@example.cm";
    expect(devisRequestSchema.safeParse({ ...VALIDE, email: tropLong }).success).toBe(false);
  });

  it("borne la description et rejette les caracteres de controle", () => {
    expect(devisRequestSchema.safeParse({ ...VALIDE, description: "a".repeat(2001) }).success).toBe(
      false
    );
    expect(
      devisRequestSchema.safeParse({ ...VALIDE, description: "texte\u0000cache" }).success
    ).toBe(false);
  });

  it("borne les surfaces et les niveaux", () => {
    expect(devisRequestSchema.safeParse({ ...VALIDE, superficieM2: -1 }).success).toBe(false);
    expect(devisRequestSchema.safeParse({ ...VALIDE, nbNiveaux: 0 }).success).toBe(false);
    expect(devisRequestSchema.safeParse({ ...VALIDE, nbNiveaux: 2.5 }).success).toBe(false);
  });

  it("accepte le champ piege sans le considerer comme une donnee metier", () => {
    const resultat = devisRequestSchema.parse({ ...VALIDE, siteWeb: "https://spam.test" });
    expect(resultat.siteWeb).toBe("https://spam.test");
  });

  it("accepte des details publics strictement bornes", () => {
    const resultat = devisRequestSchema.parse({
      ...VALIDE,
      details: { typeProjet: "construction-neuve", whatsapp: true },
    });
    expect(resultat.details).toEqual({
      typeProjet: "construction-neuve",
      whatsapp: true,
    });
  });

  it("refuse un detail inconnu, un type de projet invente ou un booleen menteur", () => {
    expect(
      devisRequestSchema.safeParse({
        ...VALIDE,
        details: { typeProjet: "construction-neuve", whatsapp: true, role: "SUPER_ADMIN" },
      }).success
    ).toBe(false);
    expect(
      devisRequestSchema.safeParse({
        ...VALIDE,
        details: { typeProjet: "projet-inconnu", whatsapp: true },
      }).success
    ).toBe(false);
    expect(
      devisRequestSchema.safeParse({
        ...VALIDE,
        details: { typeProjet: "construction-neuve", whatsapp: "oui" },
      }).success
    ).toBe(false);
  });
});

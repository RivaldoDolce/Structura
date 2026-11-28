import { describe, expect, it } from "vitest";

import { UTILISATEURS_DEMO } from "@/fixtures/utilisateurs";
import {
  schemaSaisieIdentite,
  schemaUtilisateurGestion,
} from "@/schemas/utilisateurs";

describe("schémas des utilisateurs", () => {
  it("accepte les fixtures cohérentes", () => {
    for (const utilisateur of UTILISATEURS_DEMO) {
      const valide = schemaUtilisateurGestion.safeParse(utilisateur);
      expect(valide.success, utilisateur.email).toBe(true);
    }
  });

  it("refuse un statut incohérent avec les dates", () => {
    const revoqueSansDate = {
      ...UTILISATEURS_DEMO[0]!,
      statut: "REVOQUE" as const,
      supprimeLe: null,
    };
    expect(schemaUtilisateurGestion.safeParse(revoqueSansDate).success).toBe(false);

    const actifSansVerification = {
      ...UTILISATEURS_DEMO[0]!,
      emailVerifieLe: null,
    };
    expect(schemaUtilisateurGestion.safeParse(actifSansVerification).success).toBe(false);

    const inviteVerifie = {
      ...UTILISATEURS_DEMO[0]!,
      statut: "INVITE" as const,
    };
    expect(schemaUtilisateurGestion.safeParse(inviteVerifie).success).toBe(false);
  });

  it("refuse une adresse ou un téléphone invalide", () => {
    expect(
      schemaUtilisateurGestion.safeParse({ ...UTILISATEURS_DEMO[0]!, email: "pas-une-adresse" })
        .success
    ).toBe(false);
    expect(
      schemaUtilisateurGestion.safeParse({ ...UTILISATEURS_DEMO[0]!, telephone: "12ab" })
        .success
    ).toBe(false);
  });

  it("refuse un champ inconnu", () => {
    const valide = schemaUtilisateurGestion.safeParse({
      ...UTILISATEURS_DEMO[0]!,
      motDePasse: "secret",
    });
    expect(valide.success).toBe(false);
  });

  it("accepte la saisie d'identité avec séparateurs de téléphone", () => {
    const valide = schemaSaisieIdentite.safeParse({
      prenom: "  Aïssa ",
      nom: "  Mballa ",
      telephone: "+237 6 99 12 34 56",
      pays: "Cameroun",
    });

    expect(valide.success).toBe(true);
  });

  it("refuse un nom vide et un téléphone trop court", () => {
    expect(
      schemaSaisieIdentite.safeParse({
        prenom: null,
        nom: "   ",
        telephone: null,
        pays: null,
      }).success
    ).toBe(false);

    expect(
      schemaSaisieIdentite.safeParse({
        prenom: "Aïssa",
        nom: "Mballa",
        telephone: "1234567",
        pays: "Cameroun",
      }).success
    ).toBe(false);
  });
});

import { describe, expect, it } from "vitest";

import { quoteClaimSchema } from "../claim-schema";

const JETON = "a".repeat(43);

describe("schéma de réclamation de devis", () => {
  it("accepte un jeton base64url de 43 caractères", () => {
    expect(quoteClaimSchema.safeParse({ token: JETON }).success).toBe(true);
  });

  it("nettoie les espaces de collage sans accepter un jeton vide", () => {
    const analyse = quoteClaimSchema.safeParse({ token: "  " + JETON + "  " });
    expect(analyse.success).toBe(true);
    if (analyse.success) {
      expect(analyse.data.token).toBe(JETON);
    }
    expect(quoteClaimSchema.safeParse({ token: "   " }).success).toBe(false);
  });

  it("refuse une taille, un alphabet ou un champ non conformes", () => {
    expect(quoteClaimSchema.safeParse({ token: "a".repeat(42) }).success).toBe(false);
    expect(quoteClaimSchema.safeParse({ token: "a".repeat(44) }).success).toBe(false);
    expect(quoteClaimSchema.safeParse({ token: "a".repeat(42) + " " }).success).toBe(false);
    expect(quoteClaimSchema.safeParse({ token: JETON, role: "SUPER_ADMIN" }).success).toBe(false);
  });
});

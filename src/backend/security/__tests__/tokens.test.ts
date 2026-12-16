import { describe, expect, it } from "vitest";

import {
  QuoteClaimService,
  generateOpaqueToken,
  hashToken,
  type ClaimResult,
  type ClaimStore,
} from "../tokens";

const PEPPER = "p".repeat(32);
const USER_ID = "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11";
const DEVIS_ID = "9a1c2b44-3c56-4d1e-9d79-0f6a1f0f2a22";

function magasin(resultat: ClaimResult) {
  const consommations: Array<{ tokenHash: string; profileId: string; now: Date }> = [];
  const store: ClaimStore = {
    consume: async (tokenHash, profileId, now) => {
      consommations.push({ tokenHash, profileId, now });
      return resultat;
    },
  };
  return { store, consommations };
}

describe("jetons opaques", () => {
  it("génère des jetons de 256 bits non répétables", () => {
    const jetons = new Set(Array.from({ length: 500 }, () => generateOpaqueToken()));
    expect(jetons.size).toBe(500);
    for (const jeton of jetons) {
      expect(jeton).toHaveLength(43);
      expect(jeton).toMatch(/^[A-Za-z0-9_-]{43}$/);
    }
  });

  it("hache de façon déterministe et liée au secret", () => {
    const jeton = generateOpaqueToken();
    const hash = hashToken(jeton, PEPPER);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).toBe(hashToken(jeton, PEPPER));
    expect(hash).not.toContain(jeton);
    expect(hashToken(jeton, "q".repeat(32))).not.toBe(hash);
  });
});

describe("réclamation d'un devis", () => {
  it("consomme un jeton valide par son empreinte et renvoie le devis lié", async () => {
    const { store, consommations } = magasin({ status: "linked", devisId: DEVIS_ID });
    const service = new QuoteClaimService(store, { pepper: PEPPER });
    await expect(service.claim("a".repeat(43), USER_ID)).resolves.toEqual({
      status: "linked",
      devisId: DEVIS_ID,
    });
    expect(consommations).toHaveLength(1);
    expect(consommations[0].tokenHash).toBe(hashToken("a".repeat(43), PEPPER));
    expect(consommations[0].profileId).toBe(USER_ID);
  });

  it("ne consulte pas le stockage pour un jeton malformé", async () => {
    const { store, consommations } = magasin({ status: "linked", devisId: DEVIS_ID });
    const service = new QuoteClaimService(store, { pepper: PEPPER });
    await expect(service.claim("invalide", USER_ID)).resolves.toEqual({
      status: "unknown",
      devisId: null,
    });
    expect(consommations).toHaveLength(0);
  });

  it("ne consulte pas le stockage pour un profil invalide", async () => {
    const { store, consommations } = magasin({ status: "linked", devisId: DEVIS_ID });
    const service = new QuoteClaimService(store, { pepper: PEPPER });
    await expect(service.claim("a".repeat(43), "profil")).resolves.toEqual({
      status: "unknown",
      devisId: null,
    });
    expect(consommations).toHaveLength(0);
  });

  it("propage les états de refus sans exposer de détail", async () => {
    for (const statut of ["expired", "already_used", "conflict", "unknown"] as const) {
      const { store } = magasin({ status: statut, devisId: null });
      const service = new QuoteClaimService(store, { pepper: PEPPER });
      await expect(service.claim("a".repeat(43), USER_ID)).resolves.toEqual({
        status: statut,
        devisId: null,
      });
    }
  });
});

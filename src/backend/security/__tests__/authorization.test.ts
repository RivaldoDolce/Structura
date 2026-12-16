import { describe, expect, it } from "vitest";

import { ApiError } from "@/backend/core/errors";

import {
  createSecurityContext,
  requirePermission,
  requireProjectScope,
  requireResourceOwner,
  type SecurityProfile,
} from "../authorization";

const USER_ID = "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11";
const OTHER_ID = "9a1c2b44-3c56-4d1e-9d79-0f6a1f0f2a22";

function profil(overrides: Partial<SecurityProfile> = {}): SecurityProfile {
  return {
    id: USER_ID,
    role: "CHEF_DE_PROJET",
    active: true,
    emailVerified: true,
    mfaLevel: "aal2",
    sessionId: "session-1",
    ...overrides,
  };
}

function codeOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    return (error as ApiError).code;
  }
  throw new Error("Aucune erreur levee");
}

describe("contexte de securite", () => {
  it("refuse un compte desactive", () => {
    expect(codeOf(() => createSecurityContext(profil({ active: false })))).toBe("COMPTE_DESACTIVE");
  });

  it("refuse un email non verifie", () => {
    expect(codeOf(() => createSecurityContext(profil({ emailVerified: false })))).toBe(
      "EMAIL_NON_VERIFIE"
    );
  });

  it("exige aal2 pour un compte interne", () => {
    expect(codeOf(() => createSecurityContext(profil({ mfaLevel: "aal1" })))).toBe("MFA_REQUIRED");
  });

  it("n'exige pas aal2 pour un client", () => {
    const contexte = createSecurityContext(profil({ role: "CLIENT", mfaLevel: "aal1" }));
    expect(contexte.profile.id).toBe(USER_ID);
  });

  it("refuse un role inconnu", () => {
    expect(codeOf(() => createSecurityContext({ ...profil(), role: "ROOT" as never }))).toBe(
      "FORBIDDEN"
    );
  });
});

describe("permissions", () => {
  it("autorise le proprietaire", () => {
    const contexte = createSecurityContext(profil({ role: "SUPER_ADMIN" }));
    expect(() => requirePermission(contexte, "finance.read")).not.toThrow();
  });

  it("refuse une permission absente", () => {
    const contexte = createSecurityContext(profil());
    expect(codeOf(() => requirePermission(contexte, "quotes.read"))).toBe("FORBIDDEN");
  });
});

describe("perimetre chantier", () => {
  it("autorise le proprietaire sans attribution", () => {
    const contexte = createSecurityContext(profil({ role: "SUPER_ADMIN" }));
    expect(() => requireProjectScope(contexte, { assigned: false })).not.toThrow();
  });

  it("autorise le chef de projet sur un chantier attribue", () => {
    const contexte = createSecurityContext(profil());
    expect(() => requireProjectScope(contexte, { assigned: true })).not.toThrow();
  });

  it("refuse le chef de projet sur un chantier non attribue", () => {
    const contexte = createSecurityContext(profil());
    expect(codeOf(() => requireProjectScope(contexte, { assigned: false }))).toBe("FORBIDDEN");
  });

  it("refuse le client meme avec une attribution", () => {
    const contexte = createSecurityContext(profil({ role: "CLIENT", mfaLevel: "aal1" }));
    expect(codeOf(() => requireProjectScope(contexte, { assigned: true }))).toBe("FORBIDDEN");
  });
});

describe("propriete d'une ressource client", () => {
  it("autorise le proprietaire", () => {
    const contexte = createSecurityContext(profil({ role: "CLIENT", mfaLevel: "aal1" }));
    expect(() => requireResourceOwner(contexte, USER_ID)).not.toThrow();
  });

  it("masque la ressource d'un autre client derriere un 404", () => {
    const contexte = createSecurityContext(profil({ role: "CLIENT", mfaLevel: "aal1" }));
    expect(codeOf(() => requireResourceOwner(contexte, OTHER_ID))).toBe("INTROUVABLE");
  });
});

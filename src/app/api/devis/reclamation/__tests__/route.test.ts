import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "../route";

const mocks = vi.hoisted(() => ({
  claim: vi.fn(),
  audit: vi.fn(),
  load: vi.fn(),
}));

vi.mock("@/backend/container", () => ({
  getBackend: () => ({
    route: {
      verifyToken: vi.fn().mockResolvedValue({
        userId: "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11",
        sessionId: "session-1",
        mfaLevel: "aal1",
        expiresAt: new Date(Date.now() + 60_000),
      }),
      profiles: { load: mocks.load },
      limiter: {
        consume: vi.fn().mockResolvedValue({
          allowed: true,
          limit: 10,
          remaining: 9,
          resetAt: Date.now() + 60_000,
          resetAfterSeconds: 60,
          retryAfterSeconds: 60,
        }),
      },
      audit: { record: mocks.audit },
      allowedOrigins: ["https://structura.cm"],
      corsOrigins: ["https://structura.cm"],
      rateLimitPepper: "p".repeat(32),
    },
    claims: { claim: mocks.claim },
  }),
}));

const TOKEN = "b".repeat(43);
const DEVIS_ID = "9a1c2b44-3c56-4d1e-9d79-0f6a1f0f2a22";

function requete(body: unknown = { token: TOKEN }): Request {
  return new Request("https://structura.cm/api/devis/reclamation", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + "a".repeat(43),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

function profil(role = "CLIENT") {
  return {
    id: "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11",
    role,
    active: true,
    emailVerified: true,
  };
}

describe("POST /api/devis/reclamation", () => {
  beforeEach(() => {
    mocks.claim.mockReset();
    mocks.audit.mockReset();
    mocks.load.mockReset();
    mocks.load.mockResolvedValue(profil());
    mocks.claim.mockResolvedValue({ status: "linked", devisId: DEVIS_ID });
  });

  it("réclame un devis pour un client authentifié et l audite", async () => {
    const reponse = await POST(requete());
    expect(reponse.status).toBe(200);
    await expect(reponse.json()).resolves.toEqual({ ok: true, data: { reclamation: "liee" } });
    expect(mocks.claim).toHaveBeenCalledWith(TOKEN, profil().id);
    expect(mocks.audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "devis.reclame", entityId: DEVIS_ID, actorId: profil().id })
    );
  });

  it("répond 404 sans détail lorsque le jeton est inconnu, expiré ou déjà utilisé", async () => {
    for (const status of ["unknown", "expired", "already_used", "conflict"] as const) {
      mocks.claim.mockResolvedValue({ status, devisId: null });
      const reponse = await POST(requete());
      expect(reponse.status).toBe(404);
      const corps = (await reponse.json()) as { error: { message: string } };
      expect(corps.error.message).toBe("Demande introuvable.");
    }
    expect(mocks.audit).not.toHaveBeenCalled();
  });

  it("refuse un rôle interne même authentifié", async () => {
    mocks.load.mockResolvedValue(profil("SUPER_ADMIN"));
    const reponse = await POST(requete());
    expect(reponse.status).toBe(403);
    expect(mocks.claim).not.toHaveBeenCalled();
  });

  it("refuse un corps incomplet ou un champ supplémentaire sans consommer le jeton", async () => {
    const incomplet = await POST(requete({ token: "court" }));
    expect(incomplet.status).toBe(400);
    const supplementaire = await POST(requete({ token: TOKEN, role: "SUPER_ADMIN" }));
    expect(supplementaire.status).toBe(400);
    expect(mocks.claim).not.toHaveBeenCalled();
  });
});

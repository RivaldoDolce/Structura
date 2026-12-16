import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { AuditJournal, type AuditRecord } from "@/backend/audit/journal";
import { ApiError } from "@/backend/core/errors";
import { MemoryRateStore, RateLimiter } from "@/backend/security/rate-limit";
import type { SecurityProfile } from "@/backend/security/authorization";

import { preflightResponse } from "../cors";
import { MemoryIdempotencyStore, hashIdempotencyKey } from "../idempotency";

import { createRoute, type RouteDependencies } from "../route";

const ORIGIN = "https://structura.cm";
const USER_ID = "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11";
const PEPPER = "p".repeat(32);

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

function request(
  chemin: string,
  options: { method?: string; body?: unknown; headers?: Record<string, string> } = {}
) {
  const method = options.method ?? "GET";
  const entetes: Record<string, string> = { ...options.headers };
  const corps = options.body === undefined ? undefined : JSON.stringify(options.body);
  if (corps !== undefined) {
    entetes["content-type"] = entetes["content-type"] ?? "application/json";
  }
  return new Request(ORIGIN + chemin, { method, headers: entetes, body: corps });
}

async function setup(overrides: Partial<RouteDependencies> = {}) {
  const audits: AuditRecord[] = [];
  const erreurs: unknown[] = [];
  const deps: RouteDependencies = {
    verifyToken: async () => ({
      userId: USER_ID,
      sessionId: "session-1",
      mfaLevel: "aal2",
      expiresAt: new Date(Date.now() + 60_000),
    }),
    profiles: { load: async () => profil() },
    limiter: new RateLimiter(new MemoryRateStore()),
    audit: new AuditJournal(
      {
        save: async (record) => {
          audits.push(record);
        },
      },
      { pepper: PEPPER }
    ),
    allowedOrigins: [ORIGIN],
    rateLimitPepper: PEPPER,
    reportError: (error) => {
      erreurs.push(error);
    },
    ...overrides,
  };
  return { deps, audits, erreurs };
}

describe("CORS du back-office", () => {
  it("ajoute l origine autorisee sans jamais autoriser les cookies", async () => {
    const { deps } = await setup({ corsOrigins: ["tauri://localhost"] });
    const route = createRoute<undefined>(
      {
        name: "sante",
        methods: ["GET"],
        access: "public",
        handler: async () => ({ body: { statut: "ok" } }),
      },
      deps
    );

    const reponse = await route(
      request("/api/sante", { headers: { origin: "tauri://localhost" } })
    );
    expect(reponse.status).toBe(200);
    expect(reponse.headers.get("access-control-allow-origin")).toBe("tauri://localhost");
    expect(reponse.headers.get("access-control-allow-credentials")).toBeNull();
    expect(reponse.headers.get("vary")).toContain("Origin");
  });

  it("n ajoute aucun en-tete CORS pour une origine inconnue", async () => {
    const { deps } = await setup({ corsOrigins: ["tauri://localhost"] });
    const route = createRoute<undefined>(
      {
        name: "sante",
        methods: ["GET"],
        access: "public",
        handler: async () => ({ body: { statut: "ok" } }),
      },
      deps
    );

    const reponse = await route(
      request("/api/sante", { headers: { origin: "https://attaquant.example" } })
    );
    expect(reponse.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("repond au preflight uniquement pour une origine configuree", () => {
    const autorise = preflightResponse(
      new Request(ORIGIN + "/api/chantiers", {
        method: "OPTIONS",
        headers: { origin: "tauri://localhost" },
      }),
      ["tauri://localhost"]
    );
    expect(autorise.status).toBe(204);
    expect(autorise.headers.get("access-control-allow-origin")).toBe("tauri://localhost");
    expect(autorise.headers.get("access-control-allow-headers")).toContain("Authorization");
    expect(autorise.headers.get("access-control-allow-credentials")).toBeNull();
    expect(autorise.headers.get("cache-control")).toBe("no-store");

    const refuse = preflightResponse(
      new Request(ORIGIN + "/api/chantiers", {
        method: "OPTIONS",
        headers: { origin: "https://attaquant.example" },
      }),
      ["tauri://localhost"]
    );
    expect(refuse.status).toBe(403);
    expect(refuse.headers.get("access-control-allow-origin")).toBeNull();
  });
});

describe("invariants de configuration des routes", () => {
  it("refuse une permission declaree sur une route publique", async () => {
    const { deps } = await setup();
    expect(() =>
      createRoute<undefined>(
        {
          name: "route.incoherente",
          methods: ["GET"],
          access: "public",
          permission: "finance.read",
          handler: async () => ({ body: null }),
        },
        deps
      )
    ).toThrow("Une permission exige une route authentifiee.");
  });
});

describe("fabrique de route API", () => {
  it("repond avec une enveloppe stable et les en-tetes de securite", async () => {
    const { deps } = await setup();
    const route = createRoute<undefined>(
      {
        name: "sante",
        methods: ["GET"],
        access: "public",
        handler: async () => ({ body: { statut: "ok" } }),
      },
      deps
    );

    const reponse = await route(request("/api/sante"));
    expect(reponse.status).toBe(200);
    expect(await reponse.json()).toEqual({ ok: true, data: { statut: "ok" } });
    expect(reponse.headers.get("cache-control")).toBe("no-store");
    expect(reponse.headers.get("x-content-type-options")).toBe("nosniff");
    expect(reponse.headers.get("x-request-id")).toBeTruthy();
  });

  it("refuse une methode non declaree", async () => {
    const { deps } = await setup();
    const route = createRoute<undefined>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        handler: async () => ({ status: 201, body: { cree: true } }),
      },
      deps
    );
    const reponse = await route(request("/api/devis"));
    expect(reponse.status).toBe(405);
    expect(reponse.headers.get("allow")).toBe("POST");
  });

  it("refuse une route protegee sans jeton", async () => {
    const { deps } = await setup();
    const route = createRoute<undefined>(
      {
        name: "chantiers",
        methods: ["GET"],
        access: "authenticated",
        handler: async () => ({ body: [] }),
      },
      deps
    );
    const reponse = await route(request("/api/chantiers"));
    expect(reponse.status).toBe(401);
    expect(((await reponse.json()) as { error: { code: string } }).error.code).toBe("UNAUTHORIZED");
  });

  it("refuse un jeton invalide sans detailler la cause", async () => {
    const { deps } = await setup({
      verifyToken: async () => {
        throw new ApiError("UNAUTHORIZED", "Session invalide ou expirée.", 401);
      },
    });
    const route = createRoute<undefined>(
      {
        name: "chantiers",
        methods: ["GET"],
        access: "authenticated",
        handler: async () => ({ body: [] }),
      },
      deps
    );
    const reponse = await route(
      request("/api/chantiers", { headers: { authorization: "Bearer jeton-invalide" } })
    );
    expect(reponse.status).toBe(401);
    const corps = (await reponse.json()) as { error: { message: string } };
    expect(corps.error.message).toBe("Session invalide ou expirée.");
  });

  it("refuse un compte desactive", async () => {
    const { deps } = await setup({ profiles: { load: async () => profil({ active: false }) } });
    const route = createRoute<undefined>(
      {
        name: "chantiers",
        methods: ["GET"],
        access: "authenticated",
        handler: async () => ({ body: [] }),
      },
      deps
    );
    const reponse = await route(
      request("/api/chantiers", { headers: { authorization: "Bearer jeton" } })
    );
    expect(reponse.status).toBe(403);
    expect(((await reponse.json()) as { error: { code: string } }).error.code).toBe(
      "COMPTE_DESACTIVE"
    );
  });

  it("exige la double authentification pour un compte interne", async () => {
    const { deps } = await setup({
      verifyToken: async () => ({
        userId: USER_ID,
        sessionId: "session-1",
        mfaLevel: "aal1",
        expiresAt: new Date(Date.now() + 60_000),
      }),
    });
    const route = createRoute<undefined>(
      {
        name: "chantiers",
        methods: ["GET"],
        access: "authenticated",
        handler: async () => ({ body: [] }),
      },
      deps
    );
    const reponse = await route(
      request("/api/chantiers", { headers: { authorization: "Bearer jeton" } })
    );
    expect(reponse.status).toBe(403);
    expect(((await reponse.json()) as { error: { code: string } }).error.code).toBe("MFA_REQUIRED");
  });

  it("refuse une permission absente et journalise le refus", async () => {
    const { deps, audits } = await setup();
    const route = createRoute<undefined>(
      {
        name: "finances",
        methods: ["GET"],
        access: "authenticated",
        permission: "finance.read",
        handler: async () => ({ body: [] }),
      },
      deps
    );
    const reponse = await route(
      request("/api/finances", { headers: { authorization: "Bearer jeton" } })
    );
    expect(reponse.status).toBe(403);
    expect(((await reponse.json()) as { error: { code: string } }).error.code).toBe("FORBIDDEN");
    expect(audits.some((record) => record.action === "acces.refuse")).toBe(true);
  });

  it("refuse une mutation par cookie sans origine autorisee", async () => {
    const { deps } = await setup();
    const route = createRoute<undefined>(
      {
        name: "mutation",
        methods: ["POST"],
        access: "authenticated",
        handler: async () => ({ status: 201, body: { cree: true } }),
      },
      deps
    );
    const sansOrigine = await route(
      request("/api/mutation", {
        method: "POST",
        body: { valeur: 1 },
        headers: { cookie: "structura-session=jeton-cookie" },
      })
    );
    expect(sansOrigine.status).toBe(403);
    expect(((await sansOrigine.json()) as { error: { code: string } }).error.code).toBe(
      "CSRF_REFUSE"
    );

    const mauvaiseOrigine = await route(
      request("/api/mutation", {
        method: "POST",
        body: { valeur: 1 },
        headers: { cookie: "structura-session=jeton-cookie", origin: "https://evil.test" },
      })
    );
    expect(mauvaiseOrigine.status).toBe(403);

    const valide = await route(
      request("/api/mutation", {
        method: "POST",
        body: { valeur: 1 },
        headers: { cookie: "structura-session=jeton-cookie", origin: ORIGIN },
      })
    );
    expect(valide.status).toBe(201);
  });

  it("n exige pas d origine pour un jeton Bearer non soumis au CSRF", async () => {
    const { deps } = await setup();
    const route = createRoute<undefined>(
      {
        name: "mutation",
        methods: ["POST"],
        access: "authenticated",
        handler: async () => ({ status: 201, body: { cree: true } }),
      },
      deps
    );
    const reponse = await route(
      request("/api/mutation", {
        method: "POST",
        body: { valeur: 1 },
        headers: { authorization: "Bearer jeton" },
      })
    );
    expect(reponse.status).toBe(201);
  });

  it("refuse un corps non JSON", async () => {
    const { deps } = await setup();
    const route = createRoute<{ nom: string }>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        bodySchema: z.object({ nom: z.string() }),
        handler: async ({ body }) => ({ body }),
      },
      deps
    );
    const reponse = await route(
      request("/api/devis", {
        method: "POST",
        body: { nom: "ok" },
        headers: { "content-type": "text/plain" },
      })
    );
    expect(reponse.status).toBe(415);
  });

  it("refuse un corps trop volumineux", async () => {
    const { deps } = await setup();
    const route = createRoute<{ nom: string }>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        maxBodyBytes: 5,
        bodySchema: z.object({ nom: z.string() }),
        handler: async ({ body }) => ({ body }),
      },
      deps
    );
    const reponse = await route(request("/api/devis", { method: "POST", body: { nom: "ok" } }));
    expect(reponse.status).toBe(413);
  });

  it("borne un corps chunked qui ne declare pas sa taille", async () => {
    const { deps } = await setup();
    const route = createRoute<{ nom: string }>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        maxBodyBytes: 32,
        bodySchema: z.object({ nom: z.string() }),
        handler: async ({ body }) => ({ body }),
      },
      deps
    );
    const flux = new ReadableStream<Uint8Array>({
      start(controleur) {
        controleur.enqueue(new TextEncoder().encode('{"nom":"'));
        controleur.enqueue(new TextEncoder().encode("a".repeat(100)));
        controleur.enqueue(new TextEncoder().encode('"}'));
        controleur.close();
      },
    });
    const requete = new Request(ORIGIN + "/api/devis", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: flux,
      duplex: "half",
    } as RequestInit & { duplex: "half" });

    const reponse = await route(requete);
    expect(reponse.status).toBe(413);
    expect(((await reponse.json()) as { error: { code: string } }).error.code).toBe(
      "CHARGE_TROP_VOLUMINEUSE"
    );
  });

  it("refuse un JSON invalide", async () => {
    const { deps } = await setup();
    const route = createRoute<{ nom: string }>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        bodySchema: z.object({ nom: z.string() }),
        handler: async ({ body }) => ({ body }),
      },
      deps
    );
    const reponse = await route(
      new Request(ORIGIN + "/api/devis", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
      })
    );
    expect(reponse.status).toBe(400);
  });

  it("renvoie les champs invalides sans fuite interne", async () => {
    const { deps } = await setup();
    const route = createRoute<{ nom: string }>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        bodySchema: z.object({ nom: z.string().min(2, "Nom trop court") }),
        handler: async ({ body }) => ({ body }),
      },
      deps
    );
    const reponse = await route(request("/api/devis", { method: "POST", body: { nom: "x" } }));
    expect(reponse.status).toBe(400);
    const corps = (await reponse.json()) as {
      error: { code: string; fields?: Record<string, string[]> };
    };
    expect(corps.error.code).toBe("VALIDATION");
    expect(corps.error.fields?.nom).toContain("Nom trop court");
  });

  it("refuse les champs inconnus d un schema strict", async () => {
    const { deps } = await setup();
    const executeur = vi.fn(async () => ({ body: { cree: true } }));
    const route = createRoute<{ nom: string }>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        bodySchema: z.object({ nom: z.string() }).strict(),
        handler: executeur,
      },
      deps
    );
    const reponse = await route(
      request("/api/devis", { method: "POST", body: { nom: "ok", role: "SUPER_ADMIN" } })
    );
    expect(reponse.status).toBe(400);
    expect(executeur).not.toHaveBeenCalled();
  });

  it("ne transmet que les champs declares", async () => {
    const { deps } = await setup();
    const executeur = vi.fn(async ({ body }: { body: { nom: string } }) => ({ body }));
    const route = createRoute<{ nom: string }>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        bodySchema: z.object({ nom: z.string() }),
        handler: executeur,
      },
      deps
    );
    const reponse = await route(
      request("/api/devis", { method: "POST", body: { nom: "ok", role: "SUPER_ADMIN" } })
    );
    expect(reponse.status).toBe(200);
    expect(executeur.mock.calls[0][0].body).toEqual({ nom: "ok" });
  });

  it("limite le debit et expose les en-tetes", async () => {
    const { deps } = await setup();
    const route = createRoute<undefined>(
      {
        name: "sante",
        methods: ["GET"],
        access: "public",
        rateLimit: { max: 2, windowMs: 60_000 },
        handler: async () => ({ body: { statut: "ok" } }),
      },
      deps
    );
    expect((await route(request("/api/sante"))).status).toBe(200);
    expect((await route(request("/api/sante"))).status).toBe(200);
    const refus = await route(request("/api/sante"));
    expect(refus.status).toBe(429);
    expect(refus.headers.get("retry-after")).toBeTruthy();
  });

  it("ne divulgue jamais une erreur inattendue", async () => {
    const { deps, erreurs } = await setup();
    const route = createRoute<undefined>(
      {
        name: "panne",
        methods: ["GET"],
        access: "public",
        handler: async () => {
          throw new Error("base a 10.0.0.1 mot de passe secret");
        },
      },
      deps
    );
    const reponse = await route(request("/api/panne"));
    expect(reponse.status).toBe(500);
    const texte = await reponse.text();
    expect(texte).not.toContain("10.0.0.1");
    expect(texte).not.toContain("secret");
    expect(erreurs).toHaveLength(1);
  });

  it("rejoue une mutation idempotente sans reexecuter le metier", async () => {
    const idempotency = new MemoryIdempotencyStore();
    const { deps } = await setup({ idempotency });
    const executeur = vi.fn(async () => ({ status: 201, body: { reference: "DV-2601-ABCDEFGH" } }));
    const route = createRoute<undefined>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        idempotency: {},
        handler: executeur,
      },
      deps
    );
    const entetes = { "idempotency-key": "commande-1234" };
    const premier = await route(
      request("/api/devis", { method: "POST", body: {}, headers: entetes })
    );
    expect(premier.status).toBe(201);

    const second = await route(
      request("/api/devis", { method: "POST", body: {}, headers: entetes })
    );
    expect(second.status).toBe(201);
    expect(second.headers.get("idempotency-replayed")).toBe("true");
    expect(await second.json()).toEqual({ ok: true, data: { reference: "DV-2601-ABCDEFGH" } });
    expect(executeur).toHaveBeenCalledTimes(1);
  });

  it("ne stocke jamais l adresse IP brute dans la portee d idempotence", async () => {
    const idempotency = new MemoryIdempotencyStore();
    const { deps } = await setup({ idempotency });
    const portees: string[] = [];
    const espion = {
      reserve: async (input: Parameters<MemoryIdempotencyStore["reserve"]>[0]) => {
        portees.push(input.scope);
        return idempotency.reserve(input);
      },
      complete: idempotency.complete.bind(idempotency),
      release: idempotency.release.bind(idempotency),
    };
    const route = createRoute<undefined>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        idempotency: {},
        handler: async () => ({ status: 201, body: { cree: true } }),
      },
      { ...deps, idempotency: espion }
    );
    await route(
      request("/api/devis", {
        method: "POST",
        body: {},
        headers: {
          "idempotency-key": "commande-7890",
          "x-forwarded-for": "203.0.113.10",
        },
      })
    );
    expect(portees).toHaveLength(1);
    expect(portees[0]).not.toContain("203.0.113.10");
  });

  it("refuse une cle d idempotence deja en cours", async () => {
    const idempotency = new MemoryIdempotencyStore();
    const { deps } = await setup({ idempotency });
    const portee = "devis|public:inconnu";
    const hash = hashIdempotencyKey("commande-5678", PEPPER, portee);
    const maintenant = new Date();
    await idempotency.reserve({
      keyHash: hash,
      scope: portee,
      now: maintenant,
      expiresAt: new Date(maintenant.getTime() + 60_000),
    });

    const route = createRoute<undefined>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        idempotency: {},
        handler: async () => ({ status: 201, body: { cree: true } }),
      },
      deps
    );
    const reponse = await route(
      request("/api/devis", {
        method: "POST",
        body: {},
        headers: { "idempotency-key": "commande-5678" },
      })
    );
    expect(reponse.status).toBe(409);
    expect(((await reponse.json()) as { error: { code: string } }).error.code).toBe("CONFLIT");
  });

  it("refuse une cle d idempotence invalide ou absente si requise", async () => {
    const { deps } = await setup({ idempotency: new MemoryIdempotencyStore() });
    const route = createRoute<undefined>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        idempotency: { required: true },
        handler: async () => ({ status: 201, body: { cree: true } }),
      },
      deps
    );
    const absente = await route(request("/api/devis", { method: "POST", body: {} }));
    expect(absente.status).toBe(400);
    const invalide = await route(
      request("/api/devis", {
        method: "POST",
        body: {},
        headers: { "idempotency-key": "cle avec espace" },
      })
    );
    expect(invalide.status).toBe(400);
  });

  it("libere la reservation lorsque le metier echoue", async () => {
    const idempotency = new MemoryIdempotencyStore();
    const { deps } = await setup({ idempotency });
    let appels = 0;
    const route = createRoute<undefined>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        idempotency: {},
        handler: async () => {
          appels += 1;
          if (appels === 1) {
            throw new ApiError("CONFLIT", "Echec temporaire.", 409);
          }
          return { status: 201, body: { cree: true } };
        },
      },
      deps
    );
    const entetes = { "idempotency-key": "commande-9012" };
    expect(
      (await route(request("/api/devis", { method: "POST", body: {}, headers: entetes }))).status
    ).toBe(409);
    expect(
      (await route(request("/api/devis", { method: "POST", body: {}, headers: entetes }))).status
    ).toBe(201);
    expect(appels).toBe(2);
  });

  it("libere la reservation lorsque le gestionnaire renvoie une erreur metier", async () => {
    const idempotency = new MemoryIdempotencyStore();
    const { deps } = await setup({ idempotency });
    let appels = 0;
    const route = createRoute<undefined>(
      {
        name: "devis",
        methods: ["POST"],
        access: "public",
        idempotency: {},
        handler: async () => {
          appels += 1;
          return appels === 1
            ? { status: 409, body: { refus: true } }
            : { status: 201, body: { cree: true } };
        },
      },
      deps
    );
    const entetes = { "idempotency-key": "commande-3456" };
    expect(
      (await route(request("/api/devis", { method: "POST", body: {}, headers: entetes }))).status
    ).toBe(409);
    expect(
      (await route(request("/api/devis", { method: "POST", body: {}, headers: entetes }))).status
    ).toBe(201);
    expect(appels).toBe(2);
  });

  it("propage les erreurs applicatives attendues", async () => {
    const { deps } = await setup();
    const route = createRoute<undefined>(
      {
        name: "conflit",
        methods: ["GET"],
        access: "public",
        handler: async () => {
          throw new ApiError("CONFLIT", "Cette ressource existe deja.", 409);
        },
      },
      deps
    );
    const reponse = await route(request("/api/conflit"));
    expect(reponse.status).toBe(409);
    expect(((await reponse.json()) as { error: { code: string } }).error.code).toBe("CONFLIT");
  });

  it("propage un identifiant de requete valide et en genere un sinon", async () => {
    const { deps } = await setup();
    const route = createRoute<undefined>(
      {
        name: "sante",
        methods: ["GET"],
        access: "public",
        handler: async () => ({ body: { statut: "ok" } }),
      },
      deps
    );
    const valide = await route(request("/api/sante", { headers: { "x-request-id": "req-123" } }));
    expect(valide.headers.get("x-request-id")).toBe("req-123");

    const invalide = await route(
      request("/api/sante", { headers: { "x-request-id": "x".repeat(200) } })
    );
    expect(invalide.headers.get("x-request-id")).not.toBe("x".repeat(200));
  });
});

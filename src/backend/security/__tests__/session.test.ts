import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair, type JWK } from "jose";
import { beforeAll, describe, expect, it } from "vitest";

import { ApiError } from "@/backend/core/errors";

import { createJwtVerifier, type VerifiedIdentity } from "../session";

const ISSUER = "https://exemple.supabase.co/auth/v1";
const AUDIENCE = "authenticated";
const USER_ID = "3f1c2b44-3c56-4d1e-9d79-0f6a1f0f2a11";

let sign: (claims?: Record<string, unknown>, expiresIn?: string) => Promise<string>;
let verify: (token: string) => Promise<VerifiedIdentity>;
let privateKey: CryptoKey;

beforeAll(async () => {
  const paire = await generateKeyPair("ES256");
  privateKey = paire.privateKey;
  const jwk: JWK = {
    ...(await exportJWK(paire.publicKey)),
    kid: "cle-1",
    alg: "ES256",
    use: "sig",
  };
  verify = createJwtVerifier({
    keyResolver: createLocalJWKSet({ keys: [jwk] }),
    issuer: ISSUER,
    audience: AUDIENCE,
  });
  sign = async (claims = {}, expiresIn = "5m") =>
    new SignJWT({ aal: "aal2", session_id: "session-1", ...claims })
      .setProtectedHeader({ alg: "ES256", kid: "cle-1" })
      .setSubject(USER_ID)
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(expiresIn)
      .sign(privateKey);
});

async function codeOf(token: string): Promise<string> {
  try {
    await verify(token);
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    return (error as ApiError).code;
  }
  throw new Error("Aucune erreur levee");
}

async function signWith(
  claims: Record<string, unknown>,
  subject: string | null = USER_ID
): Promise<string> {
  const jeton = new SignJWT(claims)
    .setProtectedHeader({ alg: "ES256", kid: "cle-1" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime("5m");
  return (subject === null ? jeton : jeton.setSubject(subject)).sign(privateKey);
}

describe("verification du jeton Supabase", () => {
  it("retourne l'identite verifiee", async () => {
    const identite = await verify(await sign());
    expect(identite.userId).toBe(USER_ID);
    expect(identite.sessionId).toBe("session-1");
    expect(identite.mfaLevel).toBe("aal2");
    expect(identite.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it("ne retourne jamais de role depuis le jeton", async () => {
    const identite = await verify(await sign({ role: "SUPER_ADMIN", permissions: ["*"] }));
    expect(identite).not.toHaveProperty("role");
    expect(identite).not.toHaveProperty("permissions");
  });

  it("considere l'absence de aal comme aal1", async () => {
    const identite = await verify(await sign({ aal: undefined }));
    expect(identite.mfaLevel).toBe("aal1");
  });

  it("refuse un jeton expire", async () => {
    expect(await codeOf(await sign({}, "-1m"))).toBe("UNAUTHORIZED");
  });

  it("refuse un mauvais auditoire", async () => {
    const jeton = await new SignJWT({ aal: "aal2" })
      .setProtectedHeader({ alg: "ES256", kid: "cle-1" })
      .setSubject(USER_ID)
      .setIssuer(ISSUER)
      .setAudience("autre")
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);
    expect(await codeOf(jeton)).toBe("UNAUTHORIZED");
  });

  it("refuse un mauvais emetteur", async () => {
    const jeton = await new SignJWT({ aal: "aal2" })
      .setProtectedHeader({ alg: "ES256", kid: "cle-1" })
      .setSubject(USER_ID)
      .setIssuer("https://attaquant.test/auth/v1")
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(privateKey);
    expect(await codeOf(jeton)).toBe("UNAUTHORIZED");
  });

  it("refuse un sujet qui n'est pas un UUID", async () => {
    expect(await codeOf(await signWith({ aal: "aal2" }, "administrateur"))).toBe("UNAUTHORIZED");
  });

  it("refuse un jeton sans sujet", async () => {
    expect(await codeOf(await signWith({ aal: "aal2" }, null))).toBe("UNAUTHORIZED");
  });

  it("refuse un jeton non signe", async () => {
    const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(
      JSON.stringify({
        sub: USER_ID,
        iss: ISSUER,
        aud: AUDIENCE,
        exp: Math.floor(Date.now() / 1000) + 300,
        aal: "aal2",
      })
    ).toString("base64url");
    expect(await codeOf(header + "." + payload + ".")).toBe("UNAUTHORIZED");
  });

  it("refuse un jeton signe avec un algorithme non autorise", async () => {
    const jeton = await new SignJWT({ aal: "aal2" })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(USER_ID)
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime("5m")
      .sign(new TextEncoder().encode("secret-partage-de-test-suffisamment-long"));
    expect(await codeOf(jeton)).toBe("UNAUTHORIZED");
  });

  it("refuse un jeton altere", async () => {
    const jeton = await sign();
    const parties = jeton.split(".");
    const charge = JSON.parse(Buffer.from(parties[1], "base64url").toString()) as Record<
      string,
      unknown
    >;
    charge.aal = "aal1";
    parties[1] = Buffer.from(JSON.stringify(charge)).toString("base64url");
    expect(await codeOf(parties.join("."))).toBe("UNAUTHORIZED");
  });

  it("refuse un jeton vide ou demesure", async () => {
    expect(await codeOf("")).toBe("UNAUTHORIZED");
    expect(await codeOf("a".repeat(5000))).toBe("UNAUTHORIZED");
  });
});

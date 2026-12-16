import { describe, expect, it } from "vitest";

import { extractAccessToken } from "../session-cookie";

const JETON = "eyJhbGciOiJFUzI1NiJ9.eyJzdWIiOiJ4In0.signature";

function encoderSession(accessToken: string): string {
  const session = JSON.stringify({ access_token: accessToken, refresh_token: "refresh" });
  return "base64-" + Buffer.from(session, "utf8").toString("base64url");
}

describe("lecture du cookie de session", () => {
  it("lit le cookie interne brut", () => {
    expect(extractAccessToken("structura-session=jeton-cookie")).toBe("jeton-cookie");
  });

  it("ne lit rien sans cookie", () => {
    expect(extractAccessToken(null)).toBeNull();
    expect(extractAccessToken("")).toBeNull();
  });

  it("decode le cookie Supabase encode", () => {
    const valeur = encoderSession(JETON);
    expect(extractAccessToken("sb-abcdefgh-auth-token=" + valeur)).toBe(JETON);
  });

  it("reconstitue un cookie Supabase decoupe", () => {
    const valeur = encoderSession(JETON);
    const milieu = Math.ceil(valeur.length / 2);
    const entete = [
      "sb-abcdefgh-auth-token.0=" + valeur.slice(0, milieu),
      "sb-abcdefgh-auth-token.1=" + valeur.slice(milieu),
    ].join("; ");
    expect(extractAccessToken(entete)).toBe(JETON);
  });

  it("refuse un cookie Supabase illisible", () => {
    expect(extractAccessToken("sb-abcdefgh-auth-token=base64-%%%")).toBeNull();
    expect(
      extractAccessToken("sb-abcdefgh-auth-token=base64-" + Buffer.from("{}").toString("base64url"))
    ).toBeNull();
  });

  it("ignore les cookies auxiliaires", () => {
    expect(
      extractAccessToken("sb-abcdefgh-auth-token-code-verifier=secret; autre=valeur")
    ).toBeNull();
  });

  it("ignore un cookie interne invalide sans masquer une session Supabase valide", () => {
    const valeur = encoderSession(JETON);
    expect(extractAccessToken("structura-session=invalide; sb-abcdefgh-auth-token=" + valeur)).toBe(
      JETON
    );
  });

  it("borne la taille de l en-tete", () => {
    expect(extractAccessToken("structura-session=" + "a".repeat(20_001))).toBeNull();
  });
});

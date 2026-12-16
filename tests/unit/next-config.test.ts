import { afterEach, describe, expect, it, vi } from "vitest";

import type { NextConfig } from "next";

async function chargerConfiguration(environnement: "production" | "development") {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", environnement);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://projet.supabase.co");
  const configuration = await import("../../next.config");
  return configuration.default as NextConfig;
}

async function entetes(configuration: NextConfig): Promise<Record<string, string>> {
  const regles = await configuration.headers?.();
  const regle = regles?.find((element) => element.source === "/(.*)");
  if (!regle) {
    throw new Error("Regle d en-tetes globale absente.");
  }
  return Object.fromEntries(regle.headers.map((element) => [element.key, element.value]));
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("configuration de securite Next", () => {
  it("applique HSTS et une CSP de production sans eval ni script CinetPay inutilise", async () => {
    const configuration = await chargerConfiguration("production");
    const valeurs = await entetes(configuration);
    const csp = valeurs["Content-Security-Policy"] ?? "";

    expect(configuration.poweredByHeader).toBe(false);
    expect(valeurs["Strict-Transport-Security"]).toContain("max-age=63072000");
    expect(valeurs["X-Frame-Options"]).toBe("DENY");
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toContain("cinetpay");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("https://projet.supabase.co");
    expect(configuration.images?.remotePatterns ?? []).toEqual([]);
  });

  it("garde les outils de developpement sans HSTS", async () => {
    const configuration = await chargerConfiguration("development");
    const valeurs = await entetes(configuration);
    const csp = valeurs["Content-Security-Policy"] ?? "";

    expect(valeurs["Strict-Transport-Security"]).toBeUndefined();
    expect(csp).toContain("unsafe-eval");
  });
});

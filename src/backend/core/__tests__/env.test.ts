import { describe, expect, it } from "vitest";

import { parseEnv } from "../env";

const PRODUCTION = {
  NODE_ENV: "production",
  DATABASE_URL: "postgresql://user:motdepasse@db.exemple.cm:5432/structura?sslmode=require",
  NEXT_PUBLIC_SUPABASE_URL: "https://exemple.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_abcdefghijklmnopqrstuvwxyz",
  SUPABASE_SECRET_KEY: "sb_secret_abcdefghijklmnopqrstuvwxyz",
  APP_ORIGIN: "https://structura.cm",
  JOURNAL_IP_PEPPER: "p".repeat(32),
  UPSTASH_REDIS_REST_URL: "https://redis.exemple.cm",
  UPSTASH_REDIS_REST_TOKEN: "jeton-de-test-suffisamment-long",
  STOCKAGE_PIECES_CHEMIN: "/var/structura/pieces",
  CRON_SECRET: "cron-secret-de-test-0123456789",
};

describe("configuration serveur", () => {
  it("accepte une configuration de developpement minimale", () => {
    const env = parseEnv({ NODE_ENV: "development" });
    expect(env.NODE_ENV).toBe("development");
  });

  it("accepte une configuration de production complete", () => {
    const env = parseEnv(PRODUCTION);
    expect(env.APP_ORIGIN).toBe("https://structura.cm");
    expect(Object.isFrozen(env)).toBe(true);
  });

  it("refuse une origine avec chemin ou identifiants", () => {
    expect(() => parseEnv({ ...PRODUCTION, APP_ORIGIN: "https://structura.cm/admin" })).toThrow();
    expect(() =>
      parseEnv({ ...PRODUCTION, NEXT_PUBLIC_SUPABASE_URL: "https://exemple.supabase.co/auth/v1" })
    ).toThrow();
  });

  it("refuse une production sans secret obligatoire", () => {
    const sansSecret = { ...PRODUCTION, JOURNAL_IP_PEPPER: "" };
    expect(() => parseEnv(sansSecret)).toThrow();
  });

  it("n exige pas la cle serveur Supabase inutilisee par le backend", () => {
    const sansCleServeur = Object.fromEntries(
      Object.entries(PRODUCTION).filter(([cle]) => cle !== "SUPABASE_SECRET_KEY")
    );
    expect(() => parseEnv(sansCleServeur)).not.toThrow();
  });

  it("traite une variable optionnelle vide comme absente", () => {
    const env = parseEnv({ ...PRODUCTION, SUPABASE_JWT_SECRET: "", TAURI_ORIGINS: "" });
    expect(env.SUPABASE_JWT_SECRET).toBeUndefined();
  });

  it("refuse un secret expose en public", () => {
    expect(() => parseEnv({ ...PRODUCTION, NEXT_PUBLIC_SUPABASE_SECRET_KEY: "fuite" })).toThrow();
  });

  it("refuse une cle secrete identique a la cle publique", () => {
    expect(() =>
      parseEnv({
        ...PRODUCTION,
        SUPABASE_SECRET_KEY: PRODUCTION.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      })
    ).toThrow();
  });

  it("refuse un secret JWT identique a une cle publique ou serveur", () => {
    expect(() =>
      parseEnv({
        ...PRODUCTION,
        SUPABASE_JWT_SECRET: PRODUCTION.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      })
    ).toThrow();
    expect(() =>
      parseEnv({
        ...PRODUCTION,
        SUPABASE_JWT_SECRET: PRODUCTION.SUPABASE_SECRET_KEY,
      })
    ).toThrow();
  });

  it("refuse une configuration Upstash partielle ou absente en production", () => {
    expect(() => parseEnv({ ...PRODUCTION, UPSTASH_REDIS_REST_TOKEN: "" })).toThrow();
    expect(() => parseEnv({ ...PRODUCTION, UPSTASH_REDIS_REST_URL: "" })).toThrow();
    expect(() =>
      parseEnv({
        ...PRODUCTION,
        UPSTASH_REDIS_REST_URL: "",
        UPSTASH_REDIS_REST_TOKEN: "",
      })
    ).toThrow();
  });

  it("refuse une origine non HTTPS en production", () => {
    expect(() => parseEnv({ ...PRODUCTION, APP_ORIGIN: "http://structura.cm" })).toThrow();
    expect(() => parseEnv({ ...PRODUCTION, APP_ORIGIN: "https://localhost:3000" })).toThrow();
    expect(() => parseEnv({ ...PRODUCTION, APP_ORIGIN: "https://[::1]" })).toThrow();
  });

  it("accepte les origines Tauri locales", () => {
    const env = parseEnv({
      ...PRODUCTION,
      TAURI_ORIGINS: "tauri://localhost, http://tauri.localhost",
    });
    expect(env.TAURI_ORIGINS).toContain("tauri://localhost");
  });

  it("refuse une origine Tauri avec chemin ou identifiants", () => {
    expect(() => parseEnv({ ...PRODUCTION, TAURI_ORIGINS: "tauri://localhost/admin" })).toThrow();
    expect(() =>
      parseEnv({ ...PRODUCTION, TAURI_ORIGINS: "https://user:pass@exemple.cm" })
    ).toThrow();
    expect(() => parseEnv({ ...PRODUCTION, TAURI_ORIGINS: "http://exemple.cm" })).toThrow();
  });

  it("refuse un stockage de limitation non chiffre hors local", () => {
    expect(() =>
      parseEnv({
        ...PRODUCTION,
        UPSTASH_REDIS_REST_URL: "http://redis.exemple.cm",
        UPSTASH_REDIS_REST_TOKEN: "jeton-de-test",
      })
    ).toThrow();
  });

  it("refuse aussi un stockage de limitation local non chiffre en production", () => {
    expect(() =>
      parseEnv({
        ...PRODUCTION,
        UPSTASH_REDIS_REST_URL: "http://localhost:6379",
        UPSTASH_REDIS_REST_TOKEN: "jeton-de-test",
      })
    ).toThrow();
  });

  it("refuse une base sans TLS verifie en production", () => {
    expect(() =>
      parseEnv({
        ...PRODUCTION,
        DATABASE_URL: "postgresql://user:motdepasse@db.exemple.cm:5432/structura",
      })
    ).toThrow();
    expect(() =>
      parseEnv({
        ...PRODUCTION,
        DATABASE_URL: "postgresql://user:motdepasse@db.exemple.cm:5432/structura?sslmode=disable",
      })
    ).toThrow();
  });

  it("refuse un sslmode duplique qui pourrait être interprété différemment", () => {
    expect(() =>
      parseEnv({
        ...PRODUCTION,
        DATABASE_URL:
          "postgresql://user:motdepasse@db.exemple.cm:5432/structura?sslmode=require&sslmode=disable",
      })
    ).toThrow();
  });

  it("refuse un secret de journalisation trop court", () => {
    expect(() => parseEnv({ ...PRODUCTION, JOURNAL_IP_PEPPER: "court" })).toThrow();
  });
});

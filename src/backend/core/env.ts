import { z } from "zod";

import { parseOriginesSupplementaires } from "./origins";

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().min(1).optional(),
    NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20).optional(),
    SUPABASE_SECRET_KEY: z.string().min(20).optional(),
    SUPABASE_JWT_SECRET: z.string().min(32).optional(),
    APP_ORIGIN: z.string().url().optional(),
    TAURI_ORIGINS: z.string().optional(),
    PORT: z
      .string()
      .regex(/^\d{2,5}$/)
      .optional(),
    JOURNAL_IP_PEPPER: z.string().min(32).optional(),
    UPSTASH_REDIS_REST_URL: z.string().url().optional(),
    UPSTASH_REDIS_REST_TOKEN: z.string().min(10).optional(),
    STOCKAGE_PIECES_CHEMIN: z.string().min(1).optional(),
    CRON_SECRET: z.string().min(16).optional(),
  })
  .passthrough();

export type Env = z.infer<typeof schema>;

const VARIABLE_PUBLIQUE_INTERDITE = /(SECRET|SERVICE_ROLE|PASSWORD|PRIVATE|DATABASE|PEPPER|TOKEN)/i;
const PREFIXE_PUBLIC = "NEXT_PUBLIC_";
const ORIGINES_LOCALES = new Set(["localhost", "127.0.0.1", "::1", "tauri.localhost"]);

function estHoteLocal(hostname: string): boolean {
  return ORIGINES_LOCALES.has(hostname.replace(/^\[|\]$/g, ""));
}

/**
 * Refuse tout secret place derriere le prefixe public : ces variables sont
 * incluses dans le bundle navigateur par Next.js.
 */
function refuserSecretsPublics(source: Record<string, string | undefined>): void {
  for (const [cle, valeur] of Object.entries(source)) {
    if (!valeur || !cle.startsWith(PREFIXE_PUBLIC)) {
      continue;
    }
    if (VARIABLE_PUBLIQUE_INTERDITE.test(cle.slice(PREFIXE_PUBLIC.length))) {
      throw new Error("Variable publique interdite : " + cle);
    }
  }
}

function verifierOrigineExacte(cle: string, valeur: string | undefined): void {
  if (!valeur) {
    return;
  }
  const sansSlashFinal = valeur.endsWith("/") ? valeur.slice(0, -1) : valeur;
  if (new URL(valeur).origin !== sansSlashFinal) {
    throw new Error("Origine invalide (chemin ou identifiants interdits) : " + cle);
  }
}

function verifierProduction(env: Env): void {
  if (env.NODE_ENV !== "production") {
    return;
  }

  const requises = [
    "DATABASE_URL",
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    "APP_ORIGIN",
    "JOURNAL_IP_PEPPER",
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "STOCKAGE_PIECES_CHEMIN",
    "CRON_SECRET",
  ] as const;
  const manquantes = requises.filter((cle) => !env[cle]);
  if (manquantes.length > 0) {
    throw new Error("Configuration de production incomplete : " + manquantes.join(", "));
  }

  for (const cle of ["NEXT_PUBLIC_SUPABASE_URL", "APP_ORIGIN"] as const) {
    const url = new URL(env[cle] as string);
    if (url.protocol !== "https:") {
      throw new Error("URL HTTPS requise en production : " + cle);
    }
    if (estHoteLocal(url.hostname)) {
      throw new Error("Origine locale interdite en production : " + cle);
    }
  }

  if (!/^postgres(ql)?:\/\//.test(env.DATABASE_URL as string)) {
    throw new Error("DATABASE_URL doit pointer vers PostgreSQL.");
  }
  let baseDeDonnees: URL;
  try {
    baseDeDonnees = new URL(env.DATABASE_URL as string);
  } catch {
    throw new Error("DATABASE_URL est invalide.");
  }
  const modesTls = baseDeDonnees.searchParams.getAll("sslmode");
  if (
    modesTls.length !== 1 ||
    (modesTls[0] !== "require" && modesTls[0] !== "verify-ca" && modesTls[0] !== "verify-full")
  ) {
    throw new Error("DATABASE_URL doit exiger TLS (sslmode=require, verify-ca ou verify-full).");
  }

  if (env.UPSTASH_REDIS_REST_URL) {
    const url = new URL(env.UPSTASH_REDIS_REST_URL);
    if (url.protocol !== "https:") {
      throw new Error("UPSTASH_REDIS_REST_URL doit utiliser HTTPS.");
    }
  }
}

/**
 * Valide la configuration au demarrage. Les erreurs ne citent jamais les
 * valeurs, seulement les variables fautives.
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  // Une variable vide equivaut a une variable absente : les fichiers .env
  // generes contiennent souvent des cles optionnelles non renseignees.
  const nettoyee = Object.fromEntries(
    Object.entries(source).filter(([, valeur]) => valeur !== undefined && valeur !== "")
  );
  refuserSecretsPublics(nettoyee);

  const resultat = schema.safeParse(nettoyee);
  if (!resultat.success) {
    const champs = resultat.error.issues.map((issue) => issue.path.join(".") || "configuration");
    throw new Error("Configuration serveur invalide : " + champs.join(", "));
  }

  const env = resultat.data;
  verifierOrigineExacte("APP_ORIGIN", env.APP_ORIGIN);
  verifierOrigineExacte("NEXT_PUBLIC_SUPABASE_URL", env.NEXT_PUBLIC_SUPABASE_URL);
  verifierOrigineExacte("UPSTASH_REDIS_REST_URL", env.UPSTASH_REDIS_REST_URL);
  if (
    env.SUPABASE_SECRET_KEY &&
    env.SUPABASE_SECRET_KEY === env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    throw new Error("La clé secrète ne peut pas être la clé publique.");
  }
  if (
    env.SUPABASE_JWT_SECRET &&
    (env.SUPABASE_JWT_SECRET === env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      env.SUPABASE_JWT_SECRET === env.SUPABASE_SECRET_KEY)
  ) {
    throw new Error("Le secret JWT doit être distinct des clés Supabase.");
  }
  if (Boolean(env.UPSTASH_REDIS_REST_URL) !== Boolean(env.UPSTASH_REDIS_REST_TOKEN)) {
    throw new Error("UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN vont ensemble.");
  }
  verifierProduction(env);
  parseOriginesSupplementaires(env.TAURI_ORIGINS);
  return Object.freeze(env);
}

let cache: Env | null = null;

/** Lecture paresseuse : les tests et le build ne dependent pas du fichier .env. */
export function getEnv(): Env {
  if (!cache) {
    cache = parseEnv(process.env as Record<string, string | undefined>);
  }
  return cache;
}

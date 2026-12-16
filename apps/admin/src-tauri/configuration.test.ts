import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * Garde-fous de configuration du shell Tauri.
 *
 * Ces réglages ne se voient pas dans l'interface : ils se perdent donc
 * facilement lors d'une mise à jour. Les vérifier ici évite qu'un `csp: null`
 * hérité du modèle de départ réouvre la surface d'injection.
 */

const ici = dirname(fileURLToPath(import.meta.url));
const RACINE = resolve(ici, "..");

interface ConfigTauri {
  identifier: string;
  build: { frontendDist: string; devUrl: string };
  app: {
    windows: unknown[];
    withGlobalTauri: boolean;
    security: {
      csp: Record<string, string>;
      assetProtocol: { enable: boolean; scope: string[] };
      freezePrototype: boolean;
      pattern: { use: string };
      capabilities: string[];
    };
  };
  bundle: { active: boolean };
}

const CONFIG = JSON.parse(
  readFileSync(resolve(RACINE, "src-tauri/tauri.conf.json"), "utf8"),
) as ConfigTauri;
const CAPACITE = JSON.parse(
  readFileSync(resolve(RACINE, "src-tauri/capabilities/default.json"), "utf8"),
) as { identifier: string; windows: string[]; permissions: string[] };

describe("configuration Tauri", () => {
  it("n'expose aucune API globale au WebView", () => {
    expect(CONFIG.app.withGlobalTauri).toBe(false);
  });

  it("impose une CSP complète plutôt qu'une politique nulle", () => {
    expect(CONFIG.app.security.csp).toBeTypeOf("object");
    expect(CONFIG.app.security.csp["default-src"]).toBe("'none'");
    expect(CONFIG.app.security.csp["object-src"]).toBe("'none'");
    expect(CONFIG.app.security.csp["frame-ancestors"]).toBe("'none'");
    expect(CONFIG.app.security.csp["base-uri"]).toBe("'none'");
    expect(CONFIG.app.security.csp["form-action"]).toBe("'none'");
    expect(CONFIG.app.security.csp["script-src"]).toBe("'self'");
  });

  it("n'autorise aucune origine distante ni évaluation dynamique", () => {
    const valeurs = Object.values(CONFIG.app.security.csp).join(" ");
    expect(valeurs).not.toContain("unsafe-eval");
    expect(valeurs).not.toContain("*");
    expect(valeurs).not.toMatch(/https:\/\/(?!ipc\.localhost)/);
  });

  it("réserve le style en ligne aux styles, jamais aux scripts", () => {
    // `unsafe-inline` est indispensable aux styles produits par Tailwind, mais
    // doit rester absent des scripts : un script en ligne arbitraire serait une
    // exécution de code dans l'origine interne.
    expect(CONFIG.app.security.csp["style-src"]).toBe("'self' 'unsafe-inline'");
    expect(CONFIG.app.security.csp["script-src"]).not.toContain("unsafe-inline");
  });

  it("réserve l'invocation IPC aux transports que le cœur dessert", () => {
    const connect = CONFIG.app.security.csp["connect-src"];
    expect(connect).toContain("ipc:");
    expect(connect).toContain("http://ipc.localhost");
    expect(connect).not.toContain("ws:");
  });

  it("désactive le protocole d'assets et la fenêtre statique", () => {
    expect(CONFIG.app.security.assetProtocol.enable).toBe(false);
    expect(CONFIG.app.security.assetProtocol.scope).toEqual([]);
    expect(CONFIG.app.windows).toEqual([]);
  });

  it("gèle les prototypes et référence une seule capabilité", () => {
    expect(CONFIG.app.security.freezePrototype).toBe(true);
    expect(CONFIG.app.security.pattern.use).toBe("brownfield");
    expect(CONFIG.app.security.capabilities).toEqual([CAPACITE.identifier]);
  });

  it("sert le bundle local et le serveur de développement attendus", () => {
    expect(CONFIG.build.frontendDist).toBe("../dist");
    expect(CONFIG.build.devUrl).toBe("http://localhost:5173");
    expect(CONFIG.identifier).toBe("cm.structura.admin");
    expect(CONFIG.bundle.active).toBe(true);
  });
});

describe("capabilité de la fenêtre principale", () => {
  it("ne vise qu'une fenêtre et ne réclame que les commandes applicatives", () => {
    expect(CAPACITE.windows).toEqual(["principale"]);
    expect([...CAPACITE.permissions].sort()).toEqual(
      [
        "allow-admin-executer",
        "allow-auth-annuler-mfa",
        "allow-auth-bootstrap",
        "allow-auth-deconnexion",
        "allow-auth-login",
        "allow-auth-statut",
        "allow-auth-verifier-mfa",
        "allow-info-application",
        "core:default",
      ].sort(),
    );
  });

  it("n'accorde aucune permission de plugin à portée large", () => {
    for (const permission of CAPACITE.permissions) {
      expect(permission.startsWith("shell:")).toBe(false);
      expect(permission.startsWith("fs:")).toBe(false);
      expect(permission.startsWith("http:")).toBe(false);
      expect(permission.startsWith("process:")).toBe(false);
    }
  });
});

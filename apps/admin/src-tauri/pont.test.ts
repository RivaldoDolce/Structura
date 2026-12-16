import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CODE_ERREUR,
  TauriIndisponible,
  executerAdmin,
  estDisponible,
  estErreurCommande,
  type ErreurCommande,
} from "./pont";

/**
 * Le pont IPC est la seule porte entre l'interface et le Rust. Ces tests
 * vérifient qu'il refuse tout hors du shell, qu'il n'invente pas d'enveloppe
 * et qu'aucune erreur brute ne remonte à l'écran.
 */

type Invocation = (commande: string, arguments_: unknown) => Promise<unknown>;

function installer(invocation: Invocation): void {
  (globalThis as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ = { invoke: invocation };
}

afterEach(() => {
  delete (globalThis as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
});

describe("détection du shell Tauri", () => {
  it("ne se croit jamais disponible dans un navigateur", () => {
    expect(estDisponible()).toBe(false);
  });

  it("reconnaît un pont qui expose l'invocation", () => {
    installer(async () => null);
    expect(estDisponible()).toBe(true);
  });

  it("refuse un objet global incomplet plutôt que de planter", () => {
    (globalThis as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ = { invoke: "pas une fonction" };
    expect(estDisponible()).toBe(false);
  });
});

describe("appel d'une commande", () => {
  it("refuse d'appeler hors du shell avec un code explicite", async () => {
    await expect(executerAdmin("GET", "/api/admin/chantiers")).rejects.toMatchObject({
      code: CODE_ERREUR.TAURI_INDISPONIBLE,
    });
  });

  it("transmet la méthode, le chemin et les options dans l'ordre attendu par Rust", async () => {
    const invocation = vi.fn(async () => ({
      statut: 200,
      corps: { ok: true, data: [] },
      identifiantRequete: "req-1",
    }));
    installer(invocation);

    const reponse = await executerAdmin("POST", "/api/admin/chantiers", {
      corps: { nom: "Villa Mballa" },
      cleIdempotence: "8f5b3c2a-1e4d-4b7a-9c6f-0d1e2f3a4b5c",
      delaiMs: 5_000,
    });

    expect(invocation).toHaveBeenCalledTimes(1);
    expect(invocation).toHaveBeenCalledWith("admin_executer", {
      demande: {
        methode: "POST",
        chemin: "/api/admin/chantiers",
        corps: '{"nom":"Villa Mballa"}',
        cleIdempotence: "8f5b3c2a-1e4d-4b7a-9c6f-0d1e2f3a4b5c",
        delaiMs: 5_000,
      },
    });
    expect(reponse.statut).toBe(200);
    expect(reponse.corps).toEqual({ ok: true, data: [] });
  });

  it("n'envoie ni corps ni clé quand la requête n'en a pas", async () => {
    const invocation = vi.fn(async () => ({ statut: 204, corps: null, identifiantRequete: null }));
    installer(invocation);

    await executerAdmin("GET", "/api/admin/chantiers");

    expect(invocation).toHaveBeenCalledWith("admin_executer", {
      demande: {
        methode: "GET",
        chemin: "/api/admin/chantiers",
        corps: null,
        cleIdempotence: null,
        delaiMs: null,
      },
    });
  });
});

describe("erreurs", () => {
  it("reconnaît la forme d'erreur publiée par Tauri", () => {
    expect(estErreurCommande({ code: "SESSION_EXPIREE", message: "Session expirée." })).toBe(true);
    expect(estErreurCommande({ code: 42, message: "x" })).toBe(false);
    expect(estErreurCommande({ code: "X" })).toBe(false);
    expect(estErreurCommande(null)).toBe(false);
    expect(estErreurCommande("ERREUR")).toBe(false);
  });

  it("ne relaie jamais une erreur technique brute", async () => {
    installer(async () => {
      throw new Error("failed at https://admin.example.test with token jeton-acces");
    });

    const erreur = (await executerAdmin("GET", "/api/admin/chantiers").catch(
      (cause: unknown) => cause,
    )) as ErreurCommande;

    expect(erreur.code).toBe(CODE_ERREUR.ERREUR_TECHNIQUE);
    expect(erreur.message).not.toContain("jeton-acces");
    expect(erreur.message).not.toContain("https://");
  });

  it("conserve un code publié par Rust et sa phrase", async () => {
    installer(async () => {
      throw { code: "REQUETE_INVALIDE", message: "Chemin d'API invalide." };
    });

    await expect(executerAdmin("GET", "/api/../etc")).rejects.toEqual({
      code: "REQUETE_INVALIDE",
      message: "Chemin d'API invalide.",
    });
  });

  it("rejette une réponse hors contrat plutôt que de la laisser passer", async () => {
    installer(async () => ({ statut: "200", corps: {}, identifiantRequete: null }));

    await expect(executerAdmin("GET", "/api/admin/chantiers")).rejects.toMatchObject({
      code: CODE_ERREUR.REPONSE_INVALIDE,
    });
  });

  it("expose une instance dédiée pour l'absence de shell", () => {
    const erreur = new TauriIndisponible();
    expect(erreur).toBeInstanceOf(Error);
    expect(erreur.code).toBe("TAURI_INDISPONIBLE");
  });
});

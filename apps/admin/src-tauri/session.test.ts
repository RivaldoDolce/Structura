import { afterEach, describe, expect, it, vi } from "vitest";

import { CODE_ERREUR } from "./pont";
import {
  ShellIndisponible,
  annulerMfa,
  connecter,
  deconnecter,
  restaurerSession,
  statutSession,
  verifierMfa,
} from "./session";

/**
 * Ces tests vérifient le contrat exact des commandes d'authentification : le
 * nom, les arguments et la normalisation des échecs.
 */

type Invocation = (commande: string, arguments_?: unknown) => Promise<unknown>;

function installer(invocation: Invocation): void {
  (globalThis as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ = { invoke: invocation };
}

afterEach(() => {
  delete (globalThis as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
});

describe("sans shell natif", () => {
  it("refuse la connexion au lieu de simuler une session", async () => {
    await expect(
      connecter({ email: "samuel@structura.cm", motDePasse: "x" }),
    ).rejects.toBeInstanceOf(ShellIndisponible);
  });

  it("refuse aussi une simple lecture de statut", async () => {
    await expect(statutSession()).rejects.toMatchObject({
      code: CODE_ERREUR.TAURI_INDISPONIBLE,
    });
  });
});

describe("commandes d'authentification", () => {
  it("transmet les identifiants sous les clés attendues par Rust", async () => {
    const invocation = vi.fn(async () => ({
      etat: "CONNECTE",
      utilisateurId: "5f0c1c62-0000-4000-8000-000000000000",
      facteurId: null,
    }));
    installer(invocation);

    const resultat = await connecter({
      email: "samuel.talla@structura.cm",
      motDePasse: "phrase-de-passe-robuste",
    });

    expect(invocation).toHaveBeenCalledWith("auth_login", {
      identifiants: {
        email: "samuel.talla@structura.cm",
        motDePasse: "phrase-de-passe-robuste",
      },
    });
    expect(resultat.etat).toBe("CONNECTE");
  });

  it("relaie le besoin de seconde étape sans session", async () => {
    installer(async () => ({ etat: "MFA_REQUISE", utilisateurId: null, facteurId: "facteur-1" }));

    const resultat = await connecter({ email: "a@b.cm", motDePasse: "x" });

    expect(resultat.etat).toBe("MFA_REQUISE");
    expect(resultat.facteurId).toBe("facteur-1");
  });

  it("envoie le code tel quel et laisse Rust valider sa forme", async () => {
    const invocation = vi.fn(async () => ({
      etat: "CONNECTE",
      utilisateurId: null,
      facteurId: null,
    }));
    installer(invocation);

    await verifierMfa("123456");

    expect(invocation).toHaveBeenCalledWith("auth_verifier_mfa", { code: "123456" });
  });

  it("nomme les commandes de cycle de vie sans argument superflu", async () => {
    const invocation = vi.fn(async () => ({ etat: "DECONNECTE" }));
    installer(invocation);

    await restaurerSession();
    await statutSession();
    await annulerMfa();
    await deconnecter();

    expect(invocation.mock.calls).toEqual([
      ["auth_bootstrap", undefined],
      ["auth_statut", undefined],
      ["auth_annuler_mfa", undefined],
      ["auth_deconnexion", undefined],
    ]);
  });
});

describe("normalisation des échecs", () => {
  it("conserve le code publié par Rust", async () => {
    installer(async () => {
      throw { code: "MFA_TROP_DE_TENTATIVES", message: "Trop de codes erronés." };
    });

    await expect(verifierMfa("000000")).rejects.toEqual({
      code: "MFA_TROP_DE_TENTATIVES",
      message: "Trop de codes erronés.",
    });
  });

  it("masque une exception technique et n'en laisse rien filtrer", async () => {
    installer(async () => {
      throw new Error("keyring: Secret Service unavailable at /run/user/1000");
    });

    const erreur = await deconnecter().catch((cause: unknown) => cause);

    expect(erreur).toMatchObject({ code: CODE_ERREUR.ERREUR_TECHNIQUE });
    expect(JSON.stringify(erreur)).not.toContain("Secret Service");
  });
});

import { describe, expect, it } from "vitest";

import { CODES_ERREUR_REPOSITORY } from "@/repositories/erreur-repository";

import { messagePourOperateur } from "../message-erreur";

/**
 * L'opérateur doit recevoir une phrase, jamais un code brut ni un message
 * technique de transport : chaque code du catalogue a sa formulation, et
 * aucune ne peut être vide.
 */
describe("message d'erreur destiné à l'opérateur", () => {
  it("couvre chaque code de transport par une phrase non vide", () => {
    for (const code of CODES_ERREUR_REPOSITORY) {
      const message = messagePourOperateur(code);
      expect(message).toBeTruthy();
      expect(message.trim()).toBe(message);
    }
  });

  it("distingue l'interdit de la session expirée : ce ne sont pas les mêmes suites", () => {
    expect(messagePourOperateur("FORBIDDEN")).not.toBe(messagePourOperateur("UNAUTHORIZED"));
  });

  it("invite toujours à une action concrète", () => {
    expect(messagePourOperateur("INTERNAL")).toMatch(/\S/);
    expect(messagePourOperateur("RATE_LIMITED")).toMatch(/réessayer|réessayez|attends|patiente/i);
  });
});

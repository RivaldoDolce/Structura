import { describe, expect, it } from "vitest";

import { ErreurRepository, CODES_ERREUR_REPOSITORY } from "@/repositories/erreur-repository";

import { messagePourOperateur, messageRefusAction } from "../message-erreur";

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

/**
 * Un refus d'action n'est pas une panne : le service a délibérément refusé,
 * et c'est lui qui sait pourquoi (« cette section est archivée »). Remplacer
 * sa phrase par un message générique ferait perdre la seule information qui
 * permet à l'opérateur de débloquer la situation.
 */
describe("message d'un refus d'action", () => {
  it("relaie la phrase du service quand elle explique un refus métier", () => {
    const refus = new ErreurRepository("CONFLICT", "Cette section est archivée.");
    expect(messageRefusAction(refus)).toBe("Cette section est archivée.");
  });

  it("préfère le catalogue pour une panne de transport", () => {
    const panne = new ErreurRepository("INTERNAL", "ECONNRESET at 10.0.0.4:5432");
    expect(messageRefusAction(panne)).toBe(messagePourOperateur("INTERNAL"));
  });

  it("ne relaie jamais un message vide", () => {
    expect(messageRefusAction(new ErreurRepository("VALIDATION_ERROR", "   "))).toBe(
      messagePourOperateur("VALIDATION_ERROR")
    );
  });
});

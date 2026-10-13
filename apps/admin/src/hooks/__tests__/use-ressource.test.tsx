import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ErreurRepository } from "@/repositories/erreur-repository";

import { useRessource } from "../use-ressource";

/**
 * Machine d'états unique des écrans : chargement, données, erreur, interdit.
 * Un écran qui reçoit `interdit` affiche la page de permissions ; `erreur`
 * affiche la page d'erreur ; les deux sont distinctes parce que les suites
 * diffèrent — réessayer ne rendra jamais une permission.
 */
describe("useRessource", () => {
  it("passe par le chargement avant d'exposer les données", async () => {
    let relancer!: () => void;
    const attente = new Promise<void>((resolve) => {
      relancer = resolve;
    });

    const { result } = renderHook(() => useRessource(() => attente.then(() => 42), []));
    expect(result.current.statut).toBe("chargement");

    relancer();
    await waitFor(() => expect(result.current.statut).toBe("succes"));
    expect(result.current).toEqual({ statut: "succes", donnees: 42 });
  });

  it("normalise une rejet inconnu en erreur exploitable", async () => {
    const { result } = renderHook(() => useRessource(() => Promise.reject(new Error("panne")), []));

    await waitFor(() => expect(result.current.statut).toBe("erreur"));
    if (result.current.statut !== "erreur") return;
    expect(result.current.erreur.code).toBe("INTERNAL");
  });

  it("distingue l'interdit de l'erreur : FORBIDDEN n'encourage pas à réessayer", async () => {
    const refus = new ErreurRepository("FORBIDDEN", "Permission insuffisante");
    const { result } = renderHook(() => useRessource(() => Promise.reject(refus), []));

    await waitFor(() => expect(result.current.statut).toBe("interdit"));
    if (result.current.statut !== "interdit") return;
    expect(result.current.erreur).toBe(refus);
  });

  it("ignore la réponse d'une ressource remplacée entre-temps", async () => {
    let relancerAncienne!: (valeur: string) => void;
    const ancienne = new Promise<string>((resolve) => {
      relancerAncienne = resolve;
    });

    const { result, rerender } = renderHook(
      ({ charger }: { charger: () => Promise<string> }) => useRessource(charger, [charger]),
      { initialProps: { charger: () => ancienne } }
    );

    rerender({ charger: () => Promise.resolve("nouveau") });
    await waitFor(() => expect(result.current).toEqual({ statut: "succes", donnees: "nouveau" }));

    // L'ancienne promesse se résout après coup : elle ne doit rien écraser.
    relancerAncienne("ancien");
    await ancienne;
    await Promise.resolve();
    expect(result.current).toEqual({ statut: "succes", donnees: "nouveau" });
  });
});

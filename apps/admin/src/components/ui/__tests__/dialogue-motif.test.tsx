import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DialogueMotif } from "../dialogue-motif";

/**
 * Le motif est une pièce d’audit : le dialogue refuse un texte vide ou trop
 * court avant d’appeler l’action, et transmet une valeur nettoyée.
 */
function afficher(onConfirmer = vi.fn(), onFermer = vi.fn()) {
  render(
    <DialogueMotif
      titre="Annuler la commande"
      consequence="La commande sera close."
      libelleConfirmer="Confirmer l’annulation"
      onConfirmer={onConfirmer}
      onFermer={onFermer}
    />
  );

  return { onConfirmer, onFermer };
}

describe("DialogueMotif", () => {
  it("refuse un motif vide sans appeler l’action", async () => {
    const gestes = afficher();

    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer l’annulation" })
    );

    expect(await screen.findByText(/au moins 5 caractères/i)).toBeVisible();
    expect(gestes.onConfirmer).not.toHaveBeenCalled();
  });

  it("refuse un motif trop court", async () => {
    const gestes = afficher();

    await userEvent.type(screen.getByLabelText(/motif de la décision/i), "ok");
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer l’annulation" })
    );

    expect(await screen.findByText(/au moins 5 caractères/i)).toBeVisible();
    expect(gestes.onConfirmer).not.toHaveBeenCalled();
  });

  it("transmet un motif nettoyé quand il est valide", async () => {
    const gestes = afficher();

    await userEvent.type(
      screen.getByLabelText(/motif de la décision/i),
      "  Vérifié avec CinetPay  "
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer l’annulation" })
    );

    expect(gestes.onConfirmer).toHaveBeenCalledWith("Vérifié avec CinetPay");
  });

  it("ferme sans confirmer", async () => {
    const gestes = afficher();

    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(gestes.onFermer).toHaveBeenCalledTimes(1);
    expect(gestes.onConfirmer).not.toHaveBeenCalled();
  });
});

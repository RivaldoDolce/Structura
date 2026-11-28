import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DialogueDepense } from "../dialogue-depense";

/**
 * La dépense est un entier positif en FCFA. Un justificatif non HTTPS est
 * refusé : un lien exécutable n’entre pas dans un dossier comptable.
 */
describe("DialogueDepense", () => {
  it("refuse un montant nul et un justificatif non HTTPS", async () => {
    const onEnregistrer = vi.fn();
    render(<DialogueDepense onEnregistrer={onEnregistrer} onFermer={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/libellé/i), "Ciment");
    await userEvent.clear(screen.getByLabelText(/montant/i));
    await userEvent.type(screen.getByLabelText(/montant/i), "0");
    await userEvent.type(
      screen.getByLabelText(/justificatif/i),
      "http://exemple.sn/recu.pdf"
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enregistrer la dépense" })
    );

    expect(screen.getByText(/entier strictement positif/)).toBeVisible();
    expect(screen.getByText(/HTTPS requis/)).toBeVisible();
    expect(onEnregistrer).not.toHaveBeenCalled();
  });

  it("enregistre une dépense entière avec justificatif HTTPS", async () => {
    const onEnregistrer = vi.fn();
    render(<DialogueDepense onEnregistrer={onEnregistrer} onFermer={vi.fn()} />);

    await userEvent.type(
      screen.getByLabelText(/libellé/i),
      "  Location grue  "
    );
    await userEvent.clear(screen.getByLabelText(/montant/i));
    await userEvent.type(screen.getByLabelText(/montant/i), "250000");
    await userEvent.clear(screen.getByLabelText(/date/i));
    await userEvent.type(screen.getByLabelText(/date/i), "2026-10-22");
    await userEvent.type(
      screen.getByLabelText(/justificatif/i),
      "https://structura.example/justificatifs/grue.pdf"
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enregistrer la dépense" })
    );

    expect(onEnregistrer).toHaveBeenCalledWith({
      libelle: "Location grue",
      montantFcfa: 250_000,
      categorie: "MATERIAUX",
      dateDepense: "2026-10-22",
      justificatifUrl: "https://structura.example/justificatifs/grue.pdf",
    });
  });
});

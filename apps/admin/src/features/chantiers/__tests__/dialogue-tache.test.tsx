import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TACHES_DEMO } from "@/fixtures/chantiers";

import { DialogueTache } from "../dialogue-tache";

/**
 * Le formulaire de tâche ne porte jamais le statut. Les champs vides
 * deviennent `null`, et une fin antérieure au début est refusée avant
 * d’atteindre le dépôt.
 */
describe("DialogueTache", () => {
  it("refuse un titre vide", async () => {
    const onEnregistrer = vi.fn();
    render(
      <DialogueTache
        mode="creation"
        onEnregistrer={onEnregistrer}
        onFermer={vi.fn()}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Créer la tâche" }));

    expect(screen.getByText(/Titre de tâche requis/)).toBeVisible();
    expect(onEnregistrer).not.toHaveBeenCalled();
  });

  it("envoie une saisie normalisée, sans statut ni ordre", async () => {
    const onEnregistrer = vi.fn();
    render(
      <DialogueTache
        mode="creation"
        onEnregistrer={onEnregistrer}
        onFermer={vi.fn()}
      />
    );

    await userEvent.type(
      screen.getByLabelText(/titre/i),
      "  Contrôle des fondations  "
    );
    await userEvent.type(
      screen.getByLabelText(/description/i),
      "  Vérifier les ferraillages.  "
    );
    await userEvent.click(screen.getByRole("button", { name: "Créer la tâche" }));

    expect(onEnregistrer).toHaveBeenCalledWith({
      titre: "Contrôle des fondations",
      description: "Vérifier les ferraillages.",
      priorite: "NORMALE",
      dateDebut: null,
      dateFin: null,
      assigneA: null,
    });
    expect(onEnregistrer.mock.calls[0]![0]).not.toHaveProperty("statut");
    expect(onEnregistrer.mock.calls[0]![0]).not.toHaveProperty("ordre");
  });

  it("préremplit l’édition et refuse une fin antérieure au début", async () => {
    const tache = TACHES_DEMO[3]!;
    render(
      <DialogueTache
        mode="edition"
        tache={tache}
        onEnregistrer={vi.fn()}
        onFermer={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/titre/i)).toHaveValue(tache.titre);

    await userEvent.clear(screen.getByLabelText("Début"));
    await userEvent.type(screen.getByLabelText("Début"), "2026-11-10");
    await userEvent.clear(screen.getByLabelText("Fin"));
    await userEvent.type(screen.getByLabelText("Fin"), "2026-11-01");
    await userEvent.click(
      screen.getByRole("button", { name: "Enregistrer la tâche" })
    );

    expect(screen.getByText("La fin ne peut pas précéder le début.")).toBeVisible();
  });
});

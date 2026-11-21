import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { Selecteur } from "../selecteur";

const OPTIONS = [
  { valeur: "a", libelle: "Ingénierie & construction" },
  { valeur: "b", libelle: "Ébénisterie d'art" },
];

describe("Selecteur", () => {
  it("présente le libellé et toutes les options", () => {
    render(<Selecteur id="s" label="Section" valeur="a" options={OPTIONS} onChangement={vi.fn()} />);

    expect(screen.getByRole("combobox", { name: "Section" })).toHaveValue("a");
    expect(screen.getByRole("option", { name: "Ébénisterie d'art" })).toBeInTheDocument();
  });

  it("notifie le changement avec la valeur choisie", async () => {
    const utilisateur = userEvent.setup();
    const onChangement = vi.fn();
    render(<Selecteur id="s" label="Section" valeur="a" options={OPTIONS} onChangement={onChangement} />);

    await utilisateur.selectOptions(screen.getByRole("combobox"), "b");

    expect(onChangement).toHaveBeenCalledWith("b");
  });

  it("rattache l'erreur au champ par aria-invalid et aria-describedby", () => {
    render(
      <Selecteur
        id="s"
        label="Section"
        valeur="a"
        options={OPTIONS}
        onChangement={vi.fn()}
        erreur="Section introuvable."
      />
    );

    const champ = screen.getByRole("combobox");
    expect(champ).toHaveAttribute("aria-invalid", "true");
    expect(champ).toHaveAccessibleDescription(/introuvable/i);
  });
});

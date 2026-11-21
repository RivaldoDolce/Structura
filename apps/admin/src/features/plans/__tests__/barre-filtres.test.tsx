import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FILTRES_PLANS_VIDES } from "@/schemas/plan";

import { BarreFiltresPlans } from "../barre-filtres";

/**
 * La barre de filtres ne garde aucun état propre : elle lit la sélection reçue
 * et la rend telle quelle. Deux sources de vérité pour la même sélection
 * finiraient par diverger.
 */
function afficher(
  filtres = FILTRES_PLANS_VIDES,
  resultats = 8,
  total = 8,
  onChangement = vi.fn()
) {
  render(
    <BarreFiltresPlans
      filtres={filtres}
      resultats={resultats}
      total={total}
      onChangement={onChangement}
    />
  );

  return { onChangement };
}

describe("BarreFiltresPlans", () => {
  it("affiche la recherche, le type, le statut et le compte", () => {
    afficher(FILTRES_PLANS_VIDES, 3, 8);

    expect(screen.getByRole("searchbox", { name: "Recherche" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Type de bâtiment" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Statut" })).toBeVisible();
    expect(screen.getByText("3 sur 8")).toBeVisible();
  });

  it("transmet la recherche sans toucher aux autres filtres", async () => {
    const { onChangement } = afficher({
      recherche: "",
      type: "duplex",
      statut: "PUBLIE",
    });

    await userEvent.type(screen.getByRole("searchbox", { name: "Recherche" }), "v");

    expect(onChangement).toHaveBeenLastCalledWith({
      recherche: "v",
      type: "duplex",
      statut: "PUBLIE",
    });
  });

  it("traduit le type choisi et son retour à tous les types", async () => {
    const { onChangement } = afficher();

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Type de bâtiment" }),
      "immeuble"
    );
    expect(onChangement).toHaveBeenLastCalledWith({
      ...FILTRES_PLANS_VIDES,
      type: "immeuble",
    });

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Type de bâtiment" }),
      ""
    );
    expect(onChangement).toHaveBeenLastCalledWith(FILTRES_PLANS_VIDES);
  });

  it("traduit le statut choisi", async () => {
    const { onChangement } = afficher();

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Statut" }),
      "ARCHIVE"
    );

    expect(onChangement).toHaveBeenLastCalledWith({
      ...FILTRES_PLANS_VIDES,
      statut: "ARCHIVE",
    });
  });

  it("ne propose la réinitialisation que sur une sélection active", async () => {
    afficher();
    expect(
      screen.queryByRole("button", { name: "Réinitialiser les filtres" })
    ).not.toBeInTheDocument();

    // Le second rendu porte la sélection active : son callback est celui
    // qu'il faut observer, le bouton appartient à cette instance-là.
    const { onChangement } = afficher({ ...FILTRES_PLANS_VIDES, statut: "BROUILLON" }, 2, 8);
    await userEvent.click(screen.getByRole("button", { name: "Réinitialiser les filtres" }));

    expect(onChangement).toHaveBeenCalledWith(FILTRES_PLANS_VIDES);
  });
});

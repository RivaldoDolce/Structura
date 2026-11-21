import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FilAriane } from "@/components/shell/fil-ariane";
import { NAVIGATION } from "@/navigation/table-navigation";

import { PLANS_DEMO } from "@/fixtures/plans";

/**
 * Le module est livré : l'entrée de navigation ne doit plus porter
 * « Bientôt », et les trois routes doivent être montées. Le fil d'Ariane est
 * dérivé de la même table, jamais écrit à la main.
 */
function afficherFil(entree: string) {
  render(
    <MemoryRouter initialEntries={[entree]}>
      <FilAriane />
    </MemoryRouter>
  );
}

describe("navigation du catalogue", () => {
  it("marque l'entrée Plans comme livrée, sur plans.read", () => {
    const entree = NAVIGATION.flatMap((groupe) => groupe.entrees).find(
      (candidat) => candidat.id === "plans"
    );

    expect(entree).toBeDefined();
    expect(entree?.route).toBe("/catalogue/plans");
    expect(entree?.permission).toBe("plans.read");
    expect(entree?.disponible).toBe(true);
  });

  it("affiche le parent et la page de création dans le fil d'Ariane", () => {
    afficherFil("/admin/catalogue/plans/nouveau");

    const fil = screen.getByRole("navigation", { name: "Fil d'Ariane" });
    expect(within(fil).getByText("Accueil")).toBeVisible();
    expect(within(fil).getByText("Catalogue")).toBeVisible();
    expect(within(fil).getByRole("link", { name: "Plans" })).toHaveAttribute(
      "href",
      "/admin/catalogue/plans"
    );
    expect(within(fil).getByText("Nouveau")).toBeVisible();
  });

  it("affiche un libellé neutre pour une fiche de plan", () => {
    afficherFil(`/admin/catalogue/plans/${PLANS_DEMO[0]!.id}`);

    const fil = screen.getByRole("navigation", { name: "Fil d'Ariane" });
    expect(within(fil).getByRole("link", { name: "Plans" })).toBeVisible();
    expect(within(fil).getByText("Détail")).toBeVisible();
  });
});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";
import { PLANS_DEMO } from "@/fixtures/plans";

import { capacitesPlans } from "../capacites";
import { TablePlans } from "../table-plans";

import type { ActionsPlans } from "../use-plans-ecran";
import type { RoleKey } from "@contracts/roles";
import type { Plan } from "@/schemas/plan";

/**
 * La table est une file de travail : chaque colonne répond à une question que
 * l'opérateur se pose avant d'agir — quel plan, pour quel type, à quel prix,
 * dans quel état. La couverture se reconnaît d'un regard, le statut s'écrit en
 * toutes lettres et les chiffres restent alignés.
 */
function actions(): ActionsPlans {
  return {
    publier: vi.fn(async () => undefined),
    depublier: vi.fn(async () => undefined),
    archiver: vi.fn(async () => undefined),
  };
}

function afficher(plans: Plan[] = [...PLANS_DEMO], role: RoleKey = "ADMIN") {
  const capacites = capacitesPlans(role);

  render(
    <MemoryRouter>
      <TablePlans
        plans={plans}
        medias={MEDIAS_DEMO}
        capacites={capacites}
        actions={actions()}
        colonneActions={capacites.modifier || capacites.publier || capacites.archiver}
      />
    </MemoryRouter>
  );

  return { capacites };
}

describe("TablePlans", () => {
  it("affiche une ligne par plan, avec les colonnes de travail", () => {
    afficher();

    expect(screen.getAllByRole("row")).toHaveLength(9);
    expect(screen.getByRole("columnheader", { name: "Plan" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Type" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Mesures" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Prix" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Ventes" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Statut" })).toBeVisible();
  });

  it("montre la référence, la couverture et le prix du premier plan", () => {
    afficher([PLANS_DEMO[0]!]);

    const ligne = screen.getAllByRole("row")[1]!;
    expect(within(ligne).getByText("Villa R+1 patio padouk")).toBeVisible();
    expect(within(ligne).getByText("ST-VILLA-R1-PAD")).toBeVisible();
    expect(within(ligne).getByText("Villa")).toBeVisible();
    expect(within(ligne).getByText(/4[\s  ]500[\s  ]000 FCFA/)).toBeVisible();
    expect(within(ligne).getByText("12")).toBeVisible();
    expect(within(ligne).getByAltText(/Villa de plain-pied ouverte sur un patio/)).toBeVisible();
  });

  it("nomme une couverture absente au lieu de laisser un cadre muet", () => {
    afficher([{ ...PLANS_DEMO[4]!, couvertureMediaId: null }]);

    expect(screen.getByLabelText("Sans couverture")).toBeVisible();
  });

  it("propose de modifier un plan vivant et de consulter un archivé", () => {
    afficher([PLANS_DEMO[0]!, PLANS_DEMO[6]!]);

    expect(screen.getByRole("link", { name: "Villa R+1 patio padouk" })).toHaveAttribute(
      "href",
      `/admin/catalogue/plans/${PLANS_DEMO[0]!.id}`
    );
    expect(screen.getByRole("link", { name: "Duplex Akon" })).toHaveAttribute(
      "href",
      `/admin/catalogue/plans/${PLANS_DEMO[6]!.id}`
    );

    const archive = screen.getByRole("link", { name: "Duplex Akon" }).closest("tr")!;
    expect(
      within(archive).getByRole("button", { name: "Consulter « Duplex Akon »" })
    ).toBeVisible();
    expect(within(archive).queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();
    expect(within(archive).queryByRole("button", { name: "Modifier" })).not.toBeInTheDocument();
  });

  it("conserve la requête de liste dans les liens de détail", async () => {
    render(
      <MemoryRouter initialEntries={["/admin/catalogue/plans?statut=BROUILLON"]}>
        <TablePlans
          plans={[PLANS_DEMO[0]!]}
          medias={MEDIAS_DEMO}
          capacites={capacitesPlans("ADMIN")}
          actions={actions()}
          colonneActions
        />
      </MemoryRouter>
    );

    const lien = screen.getByRole("link", { name: "Villa R+1 patio padouk" });
    expect(lien.getAttribute("href")).toContain("?statut=BROUILLON");

    await userEvent.click(lien);
    expect(lien).toBeVisible();
  });

  it("ne montre aucune action à un chef de projet", () => {
    afficher([PLANS_DEMO[0]!], "CHEF_DE_PROJET");

    expect(screen.queryByRole("columnheader", { name: "Actions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nouveau plan" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();
  });
});

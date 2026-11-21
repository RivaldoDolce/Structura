import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PLANS_DEMO } from "@/fixtures/plans";

import { ActionsPlan } from "../actions-plan";
import { capacitesPlans } from "../capacites";

import type { ActionsPlans } from "../use-plans-ecran";
import type { Plan } from "@/schemas/plan";

/**
 * Une ligne de catalogue n'offre que les gestes possibles. Publier s'exécute
 * directement — la ligne montre déjà ce qui sera publié — tandis que retirer
 * du catalogue se confirme toujours.
 */
function actions(): ActionsPlans {
  return {
    publier: vi.fn(async () => undefined),
    depublier: vi.fn(async () => undefined),
    archiver: vi.fn(async () => undefined),
  };
}

function afficher(plan: Plan = PLANS_DEMO[0]!, gestes = actions()) {
  render(
    <ActionsPlan plan={plan} capacites={capacitesPlans("ADMIN")} actions={gestes} />
  );

  return gestes;
}

describe("ActionsPlan", () => {
  it("propose de dépublier et d'archiver un plan publié", () => {
    afficher();

    expect(screen.getByRole("button", { name: "Dépublier" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Archiver" })).toBeVisible();
  });

  it("publie directement un brouillon complet", async () => {
    const gestes = afficher(PLANS_DEMO[4]!);

    await userEvent.click(screen.getByRole("button", { name: "Publier" }));

    expect(gestes.publier).toHaveBeenCalledWith(PLANS_DEMO[4]);
  });

  it("désactive la publication sans couverture et en donne le motif", () => {
    afficher({ ...PLANS_DEMO[4]!, couvertureMediaId: null });

    const publier = screen.getByRole("button", { name: "Publier" });
    expect(publier).toBeDisabled();
    expect(publier.getAttribute("title")).toMatch(/couverture/i);
  });

  it("confirme la dépublication avant d'agir", async () => {
    const gestes = afficher(PLANS_DEMO[0]!);

    await userEvent.click(screen.getByRole("button", { name: "Dépublier" }));
    expect(screen.getByText(/Dépublier « Villa R\+1 patio padouk »/)).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer la dépublication" })
    );
    expect(gestes.depublier).toHaveBeenCalledWith(PLANS_DEMO[0]);
  });

  it("confirme l'archivage en énonçant qu'aucune restauration n'existe", async () => {
    const gestes = afficher(PLANS_DEMO[4]!);

    await userEvent.click(screen.getByRole("button", { name: "Archiver" }));
    expect(screen.getByText(/Aucune restauration n'est proposée/)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Confirmer l'archivage" }));
    expect(gestes.archiver).toHaveBeenCalledWith(PLANS_DEMO[4]);
  });

  it("n'offre aucun geste sur un plan archivé", () => {
    afficher(PLANS_DEMO[6]!);

    expect(screen.getByText("—")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("n'offre rien à un chef de projet", () => {
    render(
      <ActionsPlan
        plan={PLANS_DEMO[4]!}
        capacites={capacitesPlans("CHEF_DE_PROJET")}
        actions={actions()}
      />
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

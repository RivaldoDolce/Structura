import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranPlanNouveau } from "../ecran-plan-nouveau";

import type { RoleKey } from "@contracts/roles";

/**
 * La création monte le formulaire une fois la médiathèque lue : un sélecteur
 * vide obligerait à recharger la page, ou pire, à saisir un identifiant. Le
 * plan naît toujours en brouillon et revient à la liste complète.
 */
function ListeProbe() {
  return <p>Liste des plans</p>;
}

function afficher(role: RoleKey = "ADMIN") {
  const depot = new MockAdminRepository({ role });

  render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={["/admin/catalogue/plans/nouveau"]}>
          <Routes>
            <Route path="/admin/catalogue/plans/nouveau" element={<EcranPlanNouveau />} />
            <Route path="/admin/catalogue/plans" element={<ListeProbe />} />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );

  return { depot };
}

async function remplir() {
  await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "Villa de test");
  await userEvent.selectOptions(
    screen.getByRole("combobox", { name: "Type de bâtiment" }),
    "villa"
  );
  await userEvent.type(screen.getByRole("textbox", { name: "Prix (FCFA)" }), "2500000");
  await userEvent.click(screen.getByRole("button", { name: "Choisir une image" }));
  await userEvent.click(
    screen.getByRole("button", { name: /Choisir « villa-patio-padouk-facade/ })
  );
}

describe("EcranPlanNouveau", () => {
  it("annonce le chargement et monte le formulaire avec la médiathèque", async () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement du formulaire");

    expect(await screen.findByRole("textbox", { name: "Référence" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Type de bâtiment" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Choisir un PDF" })).toBeVisible();
  });

  it("crée le plan en brouillon et revient à la liste", async () => {
    const { depot } = afficher();
    const creation = vi.spyOn(depot, "createPlan");

    await screen.findByRole("textbox", { name: "Référence" });
    await remplir();
    await userEvent.click(screen.getByRole("button", { name: "Créer le plan" }));

    expect(await screen.findByText("Liste des plans")).toBeVisible();
    expect(creation).toHaveBeenCalledTimes(1);
    expect(creation).toHaveBeenCalledWith(
      expect.objectContaining({
        reference: "VILLA-DE-TEST",
        titre: "Villa de test",
        typeBatiment: "villa",
        prixFcfa: 2_500_000,
        couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07",
      })
    );
    expect((await depot.listPlans()).find((plan) => plan.reference === "VILLA-DE-TEST")?.statut).toBe(
      "BROUILLON"
    );
  });

  it("refuse la création à un rôle sans plans.create", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Titre" })).not.toBeInTheDocument();
  });
});

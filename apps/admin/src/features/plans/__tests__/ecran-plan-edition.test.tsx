import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranPlanEdition } from "../ecran-plan-edition";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";

const VILLA = "9f1e2d3a-0001-4c5d-8e9f-000000000001";
const DUPLEX_ARCHIVE = "9f1e2d3a-0007-4c5d-8e9f-000000000007";

function ListeProbe() {
  const location = useLocation();
  return <p>{`Liste des plans${location.search}`}</p>;
}

function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = `/admin/catalogue/plans/${VILLA}`
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <Routes>
            <Route path="/admin/catalogue/plans/:planId" element={<EcranPlanEdition />} />
            <Route path="/admin/catalogue/plans" element={<ListeProbe />} />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

/**
 * L'édition garde deux frontières : le retour retrouve la file filtrée, et un
 * plan archivé reste consultable en lecture seule. Un formulaire désactivé
 * laisserait croire à une permission manquante ; une page vide effacerait un
 * produit terminé.
 */
describe("EcranPlanEdition", () => {
  it("préremplit le formulaire et revient à la liste filtrée", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    const modification = vi.spyOn(depot, "updatePlan");
    afficher("ADMIN", depot, `/admin/catalogue/plans/${VILLA}?statut=BROUILLON`);

    const titre = await screen.findByRole("textbox", { name: "Titre" });
    expect(titre).toHaveValue("Villa R+1 patio padouk");

    await userEvent.clear(titre);
    await userEvent.type(titre, "Villa R+1 patio padouk rénovée");
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les modifications" }));

    expect(await screen.findByText("Liste des plans?statut=BROUILLON")).toBeVisible();
    expect(modification).toHaveBeenCalledTimes(1);
    expect(modification).toHaveBeenCalledWith(
      VILLA,
      expect.objectContaining({
        titre: "Villa R+1 patio padouk rénovée",
        prixFcfa: 4_500_000,
      })
    );
  });

  it("remonte un conflit sans perdre la saisie", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    vi.spyOn(depot, "updatePlan").mockRejectedValueOnce(
      new ErreurRepository("CONFLICT", "Cette référence est déjà utilisée.")
    );
    afficher("ADMIN", depot);

    const titre = await screen.findByRole("textbox", { name: "Titre" });
    await userEvent.clear(titre);
    await userEvent.type(titre, "Villa rénovée");
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les modifications" }));

    expect(await screen.findByText("Cette référence est déjà utilisée.")).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Titre" })).toHaveValue("Villa rénovée");
  });

  it("montre un plan archivé en lecture seule, sans geste d'édition", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      `/admin/catalogue/plans/${DUPLEX_ARCHIVE}`
    );

    expect(await screen.findByText(/Plan archivé le/)).toBeVisible();
    expect(screen.getByText("Duplex Akon")).toBeVisible();
    expect(screen.getByText("Caractéristiques")).toBeVisible();
    expect(screen.getByAltText(/Façade de deux duplex jumelés/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Retour aux plans" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Enregistrer les modifications" })
    ).not.toBeInTheDocument();
  });

  it("laisse un lecteur consulter un plan archivé", async () => {
    afficher(
      "CHEF_DE_PROJET",
      new MockAdminRepository({ role: "CHEF_DE_PROJET" }),
      `/admin/catalogue/plans/${DUPLEX_ARCHIVE}`
    );

    expect(await screen.findByText(/Plan archivé le/)).toBeVisible();
    expect(screen.getByText("Duplex Akon")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Enregistrer les modifications" })
    ).not.toBeInTheDocument();
  });

  it("refuse l'édition d'un plan vivant à un lecteur", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Titre" })).not.toBeInTheDocument();
  });

  it("dit qu'un plan est introuvable sans inventer de fiche", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/catalogue/plans/9f1e2d3a-9999-4c5d-8e9f-000000000999"
    );

    expect(await screen.findByText("Plan introuvable")).toBeVisible();
    expect(screen.getByRole("button", { name: "Retour aux plans" })).toBeVisible();
  });

  it("refuse la lecture à un rôle sans plans.read", async () => {
    afficher("CLIENT");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
  });
});

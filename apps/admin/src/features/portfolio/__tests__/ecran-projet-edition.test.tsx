import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranProjetEdition } from "../ecran-projet-edition";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";

const VILLA = "0f1e2d3a-0001-4c5d-8e9f-000000000001";
const CHAMBRE_ARCHIVEE = "0f1e2d3a-0006-4c5d-8e9f-000000000006";

function ListeProbe() {
  const location = useLocation();
  return <p>{`Liste du portfolio${location.search}`}</p>;
}

function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = `/admin/contenu/portfolio/${VILLA}`
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <Routes>
            <Route path="/admin/contenu/portfolio/:projetId" element={<EcranProjetEdition />} />
            <Route path="/admin/contenu/portfolio" element={<ListeProbe />} />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

/**
 * L'édition garde deux frontières : le retour retrouve la file filtrée, et un
 * projet archivé reste consultable en lecture seule. Un formulaire désactivé
 * laisserait croire à une permission manquante ; une page vide effacerait un
 * travail terminé.
 */
describe("EcranProjetEdition", () => {
  it("préremplit le formulaire et revient à la liste filtrée", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    const modification = vi.spyOn(depot, "updateProjetPortfolio");
    afficher(
      "ADMIN",
      depot,
      `/admin/contenu/portfolio/${VILLA}?statut=BROUILLON`
    );

    const titre = await screen.findByRole("textbox", { name: "Titre" });
    expect(titre).toHaveValue("Villa Bastos");

    await userEvent.clear(titre);
    await userEvent.type(titre, "Villa Bastos rénovée");
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les modifications" }));

    expect(await screen.findByText("Liste du portfolio?statut=BROUILLON")).toBeVisible();
    expect(modification).toHaveBeenCalledTimes(1);
    expect(modification).toHaveBeenCalledWith(
      VILLA,
      expect.objectContaining({
        titre: "Villa Bastos rénovée",
        slug: "villa-bastos",
      })
    );
  });

  it("remonte un conflit d'adresse sans perdre la saisie", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    vi.spyOn(depot, "updateProjetPortfolio").mockRejectedValueOnce(
      new ErreurRepository("CONFLICT", "L'adresse « villa-bastos » est déjà utilisée.")
    );
    afficher("ADMIN", depot);

    const titre = await screen.findByRole("textbox", { name: "Titre" });
    await userEvent.clear(titre);
    await userEvent.type(titre, "Villa Bastos bis");
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les modifications" }));

    expect(await screen.findByText("L'adresse « villa-bastos » est déjà utilisée.")).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Titre" })).toHaveValue("Villa Bastos bis");
  });

  it("montre un projet archivé en lecture seule, sans geste d'édition", async () => {
    afficher("ADMIN", new MockAdminRepository({ role: "ADMIN" }), `/admin/contenu/portfolio/${CHAMBRE_ARCHIVEE}`);

    expect(await screen.findByText(/Projet archivé le/)).toBeVisible();
    expect(screen.getByText(/Chambre en bubinga/)).toBeVisible();
    expect(screen.getByText("Récit")).toBeVisible();
    expect(screen.getByText("Galerie")).toBeVisible();
    expect(screen.getByText("Contenus associés")).toBeVisible();
    expect(screen.getByText("Statut")).toBeVisible();
    expect(screen.getByAltText(/Lit à cadre massif en bubinga/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Retour aux projets" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Enregistrer les modifications" })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();
  });

  it("laisse un lecteur consulter un projet archivé", async () => {
    afficher(
      "CHEF_DE_PROJET",
      new MockAdminRepository({ role: "CHEF_DE_PROJET" }),
      `/admin/contenu/portfolio/${CHAMBRE_ARCHIVEE}`
    );

    expect(await screen.findByText(/Projet archivé le/)).toBeVisible();
    expect(screen.getByText(/Chambre en bubinga/)).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Enregistrer les modifications" })
    ).not.toBeInTheDocument();
  });

  it("refuse l'édition d'un projet vivant à un lecteur", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Titre" })).not.toBeInTheDocument();
  });

  it("dit qu'un projet est introuvable sans inventer de fiche", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/contenu/portfolio/0f1e2d3a-9999-4c5d-8e9f-000000000999"
    );

    expect(await screen.findByText("Projet introuvable")).toBeVisible();
    expect(screen.getByRole("button", { name: "Retour aux projets" })).toBeVisible();
  });

  it("refuse la lecture à un rôle sans portfolio.read", async () => {
    afficher("CLIENT");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
  });
});

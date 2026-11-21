import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranProjetNouveau } from "../ecran-projet-nouveau";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";

const SECTION_IMMOBILIER = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03";

function ListeProbe() {
  const location = useLocation();
  return <p>{`Liste du portfolio${location.search}`}</p>;
}

function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = "/admin/contenu/portfolio/nouveau"
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <Routes>
            <Route path="/admin/contenu/portfolio/nouveau" element={<EcranProjetNouveau />} />
            <Route path="/admin/contenu/portfolio" element={<ListeProbe />} />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

async function remplirLeMinimum() {
  await screen.findByRole("textbox", { name: "Titre" });
  await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "Maison Essos");
  await userEvent.type(screen.getByRole("textbox", { name: "Résumé" }), "Un résumé de carte.");
  await userEvent.type(screen.getByRole("textbox", { name: "Localisation" }), "Yaoundé");
  await userEvent.selectOptions(
    screen.getByRole("combobox", { name: "Section" }),
    SECTION_IMMOBILIER
  );
}

/**
 * La création charge le référentiel avant de monter le formulaire, enregistre
 * une saisie convertie, puis revient à la liste **complète** : un brouillon ne
 * doit pas se cacher derrière un filtre laissé par une visite précédente.
 */
describe("EcranProjetNouveau", () => {
  it("annonce le chargement avant de monter le formulaire", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement du formulaire");
  });

  it("crée un brouillon et revient à la liste complète", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    const creation = vi.spyOn(depot, "createProjetPortfolio");
    afficher("ADMIN", depot, "/admin/contenu/portfolio/nouveau?statut=BROUILLON");

    await remplirLeMinimum();
    await userEvent.click(screen.getByRole("button", { name: "Créer le projet" }));

    expect(await screen.findByText("Liste du portfolio")).toBeVisible();
    expect(creation).toHaveBeenCalledTimes(1);
    expect(creation).toHaveBeenCalledWith(
      expect.objectContaining({
        titre: "Maison Essos",
        slug: "maison-essos",
        resume: "Un résumé de carte.",
        localisation: "Yaoundé",
        sectionId: SECTION_IMMOBILIER,
        annee: null,
        surface: null,
        categorieId: null,
        couvertureMediaId: null,
        galerie: [],
        contenusAssocies: [],
      })
    );
  });

  it("remonte un conflit d'adresse dans le formulaire, sans perdre la saisie", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    vi.spyOn(depot, "createProjetPortfolio").mockRejectedValueOnce(
      new ErreurRepository(
        "CONFLICT",
        "L'adresse « maison-essos » est déjà utilisée par « Maison Essos »."
      )
    );
    afficher("ADMIN", depot);

    await remplirLeMinimum();
    await userEvent.click(screen.getByRole("button", { name: "Créer le projet" }));

    expect(
      await screen.findByText("L'adresse « maison-essos » est déjà utilisée par « Maison Essos ».")
    ).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Titre" })).toHaveValue("Maison Essos");
  });

  it("refuse la création à un rôle sans portfolio.create", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Titre" })).not.toBeInTheDocument();
  });
});

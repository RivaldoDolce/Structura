import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { CHEMIN_ADMIN } from "@/navigation/chemins";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";
import { EcranCategories } from "../ecran-categories";
import { EcranCategorieNouvelle } from "../ecran-categorie-nouvelle";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";

/**
 * Création : toujours un brouillon, jamais une publication, la place dans
 * l'arbre vient du parent porté par l'URL — jamais d'un champ du formulaire.
 * Retour à l'arbre de la section après envoi.
 */
const SECTION_INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const RACINE_GROS_OEUVRE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";

const CHEMIN_NOUVELLE = `${CHEMIN_ADMIN}/structure/sections/:sectionId/categories/nouvelle`;
const CHEMIN_ARBRE = `${CHEMIN_ADMIN}/structure/sections/:sectionId/categories`;

function afficher(
  depot: AdminRepository,
  recherche = "",
  role: RoleKey = "ADMIN"
) {
  render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter
          initialEntries={[`${CHEMIN_ADMIN}/structure/sections/${SECTION_INGENIERIE}/categories/nouvelle${recherche}`]}
        >
          <Routes>
            <Route path={CHEMIN_NOUVELLE} element={<EcranCategorieNouvelle />} />
            <Route path={CHEMIN_ARBRE} element={<EcranCategories />} />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
  return depot;
}

describe("EcranCategorieNouvelle", () => {
  it("propose l'ordre suivant parmi les racines de la section", async () => {
    afficher(new MockAdminRepository({ role: "ADMIN" }));

    expect(await screen.findByRole("heading", { name: "Nouvelle catégorie" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: /ordre/i })).toHaveValue(2);
    expect(screen.getByText("Racine de la section")).toBeInTheDocument();
  });

  it("se rattache au parent de l'URL pour l'ordre et l'emplacement", async () => {
    afficher(new MockAdminRepository({ role: "ADMIN" }), `?parentId=${RACINE_GROS_OEUVRE}`);

    expect(await screen.findByRole("heading", { name: "Nouvelle catégorie" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: /ordre/i })).toHaveValue(1);
    expect(screen.getByText("Sous « Gros oeuvre »")).toBeInTheDocument();
  });

  it("refuse l'écran sans la permission de créer", async () => {
    afficher(new MockAdminRepository({ role: "CHEF_DE_PROJET" }), "", "CHEF_DE_PROJET");

    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeInTheDocument();
  });

  it("crée un brouillon et ramène à l'arbre de la section", async () => {
    const utilisateur = userEvent.setup();
    const depot = new MockAdminRepository({ role: "ADMIN" });
    const espion = vi.spyOn(depot, "createCategorie");
    afficher(depot);

    await screen.findByRole("heading", { name: "Nouvelle catégorie" });
    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), "Toiture");
    await utilisateur.click(screen.getByRole("button", { name: /créer la catégorie/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/« Toiture » créée/);
    expect(espion).toHaveBeenCalledWith(
      expect.objectContaining({
        nom: "Toiture",
        slug: "toiture",
        sectionId: SECTION_INGENIERIE,
        parentId: null,
      })
    );
    const elements = await screen.findAllByRole("listitem");
    expect(elements.some((l) => l.textContent?.includes("Toiture"))).toBe(
      true
    );
  });

  it("remonte le conflit d'adresse sans quitter le formulaire", async () => {
    const utilisateur = userEvent.setup();
    afficher(new MockAdminRepository({ role: "ADMIN" }));

    await screen.findByRole("heading", { name: "Nouvelle catégorie" });
    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), "Doublon");
    const adresse = screen.getByRole("textbox", { name: /adresse/i });
    await utilisateur.clear(adresse);
    await utilisateur.type(adresse, "gros-oeuvre");
    await utilisateur.click(screen.getByRole("button", { name: /créer la catégorie/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/déjà utilisée/);
    expect(screen.getByRole("heading", { name: "Nouvelle catégorie" })).toBeInTheDocument();
  });
});

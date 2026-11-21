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
import { EcranCategorieEdition } from "../ecran-categorie-edition";

import type { AdminRepository } from "@/repositories/admin-repository";

/**
 * Édition : lecture via listCategories, le placement (section, parent) n'est
 * pas modifiable ici, confirmation si le formulaire a été touché.
 */
const SECTION_INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const ID_GROS_OEUVRE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";
const ID_INCONNU = "00000000-0000-4000-8000-000000000000";

const CHEMIN_EDITION = `${CHEMIN_ADMIN}/structure/sections/:sectionId/categories/:categorieId`;
const CHEMIN_ARBRE = `${CHEMIN_ADMIN}/structure/sections/:sectionId/categories`;

function afficher(id: string, depot: AdminRepository = new MockAdminRepository({ role: "ADMIN" })) {
  render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole("ADMIN")}>
        <MemoryRouter
          initialEntries={[`${CHEMIN_ADMIN}/structure/sections/${SECTION_INGENIERIE}/categories/${id}`]}
        >
          <Routes>
            <Route path={CHEMIN_EDITION} element={<EcranCategorieEdition />} />
            <Route path={CHEMIN_ARBRE} element={<EcranCategories />} />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
  return depot;
}

describe("EcranCategorieEdition", () => {
  it("pré-remplit l'identité et montre le placement en lecture", async () => {
    afficher(ID_GROS_OEUVRE);

    expect(
      await screen.findByRole("heading", { name: "Modifier la catégorie" })
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /nom/i })).toHaveValue("Gros oeuvre");
    expect(screen.getByRole("textbox", { name: /adresse/i })).toHaveValue("gros-oeuvre");
    expect(screen.getByText("Racine de la section")).toBeInTheDocument();
  });

  it("affiche un écran introuvable pour un identifiant inconnu", async () => {
    afficher(ID_INCONNU);
    expect(
      await screen.findByRole("heading", { name: /introuvable|n'existe/i })
    ).toBeInTheDocument();
  });

  it("enregistre la modification et ramène à l'arbre", async () => {
    const utilisateur = userEvent.setup();
    const depot = new MockAdminRepository({ role: "ADMIN" });
    const espion = vi.spyOn(depot, "updateCategorie");
    afficher(ID_GROS_OEUVRE, depot);

    await screen.findByRole("heading", { name: "Modifier la catégorie" });
    const nom = screen.getByRole("textbox", { name: /nom/i });
    await utilisateur.clear(nom);
    await utilisateur.type(nom, "Gros œuvre");
    await utilisateur.click(screen.getByRole("button", { name: /enregistrer/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/« Gros œuvre » enregistrée/);
    expect(espion).toHaveBeenCalledWith(
      ID_GROS_OEUVRE,
      expect.objectContaining({ nom: "Gros œuvre" })
    );
    const elements = await screen.findAllByRole("listitem");
    expect(elements.some((l) => l.textContent?.includes("Gros œuvre"))).toBe(
      true
    );
  });

  it("demande confirmation avant de quitter un formulaire modifié", async () => {
    const utilisateur = userEvent.setup();
    afficher(ID_GROS_OEUVRE);

    await screen.findByRole("heading", { name: "Modifier la catégorie" });
    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), " bis");
    await utilisateur.click(screen.getByRole("button", { name: /retour/i }));

    expect(await screen.findByRole("dialog")).toHaveTextContent(/modifications non enregistrées/i);
  });
});

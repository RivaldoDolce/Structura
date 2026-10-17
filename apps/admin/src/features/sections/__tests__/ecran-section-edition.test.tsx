import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { SECTIONS_DEMO } from "@/fixtures/sections";
import { sessionPourRole } from "@/fixtures/session";
import { CHEMIN_ADMIN } from "@/navigation/chemins";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";
import { EcranSectionEdition } from "../ecran-section-edition";

const ID_INGENIERIE = SECTIONS_DEMO[0].id;

/**
 * Edition : lecture via listSections, code fige affiche, confirmation
 * si le formulaire a ete modifie. Aucune methode hors contrat.
 */
function afficher(id: string = ID_INGENIERIE) {
  const depot = new MockAdminRepository({ role: "ADMIN" });
  render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole("ADMIN")}>
        <MemoryRouter initialEntries={[`${CHEMIN_ADMIN}/structure/sections/${id}`]}>
          <Routes>
            <Route
              path={`${CHEMIN_ADMIN}/structure/sections/:sectionId`}
              element={<EcranSectionEdition />}
            />
            <Route
              path={`${CHEMIN_ADMIN}/structure/sections`}
              element={<p>Liste des sections</p>}
            />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
  return depot;
}

describe("EcranSectionEdition", () => {
  it("pre-remplit le formulaire et fige le code", async () => {
    afficher();
    expect(await screen.findByRole("heading", { name: "Modifier la section" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /nom/i })).toHaveValue("Ingénierie & construction");
    expect(screen.getByRole("textbox", { name: /adresse/i })).toHaveValue("ingenierie");
    expect(screen.getByText("INGENIERIE")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: /code/i })).not.toBeInTheDocument();
  });

  it("affiche un ecran introuvable pour un identifiant inconnu", async () => {
    afficher("00000000-0000-4000-8000-000000000000");
    expect(
      await screen.findByRole("heading", { name: /introuvable|n'existe/i })
    ).toBeInTheDocument();
  });

  it("enregistre la modification et retourne a la liste", async () => {
    const utilisateur = userEvent.setup();
    const depot = new MockAdminRepository({ role: "ADMIN" });
    const espion = vi.spyOn(depot, "updateSection");

    render(
      <FournisseurDepot depot={depot}>
        <FournisseurSession session={sessionPourRole("ADMIN")}>
          <MemoryRouter initialEntries={[`${CHEMIN_ADMIN}/structure/sections/${ID_INGENIERIE}`]}>
            <Routes>
              <Route
                path={`${CHEMIN_ADMIN}/structure/sections/:sectionId`}
                element={<EcranSectionEdition />}
              />
              <Route
                path={`${CHEMIN_ADMIN}/structure/sections`}
                element={<p>Liste des sections</p>}
              />
            </Routes>
          </MemoryRouter>
        </FournisseurSession>
      </FournisseurDepot>
    );

    await screen.findByRole("heading", { name: "Modifier la section" });
    const nom = screen.getByRole("textbox", { name: /nom/i });
    await utilisateur.clear(nom);
    await utilisateur.type(nom, "Ingénierie modifiée");
    await utilisateur.click(screen.getByRole("button", { name: /enregistrer/i }));

    expect(await screen.findByText("Liste des sections")).toBeInTheDocument();
    expect(espion).toHaveBeenCalledWith(
      ID_INGENIERIE,
      expect.objectContaining({ nom: "Ingénierie modifiée" })
    );
  });

  it("demande confirmation avant de quitter un formulaire modifie", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    await screen.findByRole("heading", { name: "Modifier la section" });
    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), " bis");
    await utilisateur.click(screen.getByRole("button", { name: /retour/i }));

    expect(await screen.findByRole("dialog")).toHaveTextContent(/modifications non enregistrées/i);
  });
});

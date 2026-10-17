import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { CHEMIN_ADMIN } from "@/navigation/chemins";
import { sessionPourRole } from "@/fixtures/session";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";
import { EcranSectionNouvelle } from "../ecran-section-nouvelle";

import type { AdminRepository } from "@/repositories/admin-repository";

/**
 * Creation : un brouillon, jamais une publication.
 * Lue via listSections pour l'ordre propose, gardee par sections.create,
 * retour a la liste apres envoi. Depot reel, session reelle.
 */
function afficher(depot: AdminRepository = new MockAdminRepository({ role: "ADMIN" })) {
  render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole("ADMIN")}>
        <MemoryRouter initialEntries={[`${CHEMIN_ADMIN}/structure/sections/nouvelle`]}>
          <Routes>
            <Route
              path={`${CHEMIN_ADMIN}/structure/sections/nouvelle`}
              element={<EcranSectionNouvelle />}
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

describe("EcranSectionNouvelle", () => {
  it("affiche le formulaire en deux colonnes avec l'ordre propose en fin de file", async () => {
    afficher();
    expect(await screen.findByRole("heading", { name: "Nouvelle section" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Apercu public" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: /ordre/i })).toHaveValue(4);
  });

  it("refuse l'ecran sans la permission de creer", async () => {
    render(
      <FournisseurDepot depot={new MockAdminRepository({ role: "CHEF_DE_PROJET" })}>
        <FournisseurSession session={sessionPourRole("CHEF_DE_PROJET")}>
          <MemoryRouter initialEntries={[`${CHEMIN_ADMIN}/structure/sections/nouvelle`]}>
            <Routes>
              <Route
                path={`${CHEMIN_ADMIN}/structure/sections/nouvelle`}
                element={<EcranSectionNouvelle />}
              />
            </Routes>
          </MemoryRouter>
        </FournisseurSession>
      </FournisseurDepot>
    );
    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeInTheDocument();
  });

  it("cree un brouillon et retourne a la liste", async () => {
    const utilisateur = userEvent.setup();
    const depot = new MockAdminRepository({ role: "ADMIN" });
    const espion = vi.spyOn(depot, "createSection");
    afficher(depot);

    await screen.findByRole("heading", { name: "Nouvelle section" });
    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), "Menuiserie intérieure");
    await utilisateur.click(screen.getByRole("button", { name: "Creer la section" }));

    expect(await screen.findByText("Liste des sections")).toBeInTheDocument();
    expect(espion).toHaveBeenCalledWith(
      expect.objectContaining({ nom: "Menuiserie intérieure", code: "MENUISERIE_INTERIEURE" })
    );
  });

  it("remonte le conflit d'adresse sans quitter le formulaire", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    await screen.findByRole("heading", { name: "Nouvelle section" });
    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), "Doublon");
    const adresse = screen.getByRole("textbox", { name: /adresse/i });
    await utilisateur.clear(adresse);
    await utilisateur.type(adresse, "ingenierie");
    await utilisateur.click(screen.getByRole("button", { name: "Creer la section" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/déjà utilisée/);
    expect(screen.getByRole("heading", { name: "Nouvelle section" })).toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranContenuNouvelle } from "../ecran-contenu-nouvelle";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";

const INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";

function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role })
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={["/admin/contenus/nouvelle"]}>
          <Routes>
            <Route path="/admin/contenus/nouvelle" element={<EcranContenuNouvelle />} />
            <Route path="/admin/contenus" element={<p>Liste complète</p>} />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

/**
 * La création est le seul écran qui produit un contenu. Trois exigences :
 * le référentiel est prêt avant la saisie, le contenu naît brouillon, et le
 * retour se fait sur la liste complète — jamais derrière un filtre oublié.
 */
describe("EcranContenuNouvelle", () => {
  it("annonce le chargement puis propose le référentiel", async () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement du formulaire");

    expect(await screen.findByRole("combobox", { name: "Section" })).toBeEnabled();
    expect(screen.getByRole("option", { name: "Ingénierie & construction" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Choisir une image" })).toBeVisible();
  });

  it("crée un brouillon et revient à la liste complète", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    afficher("ADMIN", depot);

    await screen.findByRole("combobox", { name: "Type de contenu" });
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Type de contenu" }),
      "ARTICLE"
    );
    await userEvent.type(
      screen.getByRole("textbox", { name: "Titre" }),
      "Contrôle qualité du béton"
    );
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Section" }), INGENIERIE);

    await userEvent.click(screen.getByRole("button", { name: "Créer le contenu" }));

    expect(await screen.findByText("Liste complète")).toBeVisible();

    const contenus = await depot.listContenus();
    expect(contenus).toHaveLength(13);
    const cree = contenus.find((contenu) => contenu.slug === "controle-qualite-du-beton");
    expect(cree).toMatchObject({
      type: "ARTICLE",
      sectionId: INGENIERIE,
      statut: "BROUILLON",
      publieLe: null,
    });
  });

  it("garde la saisie quand le service refuse l'adresse", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    afficher("ADMIN", depot);

    await screen.findByRole("combobox", { name: "Type de contenu" });
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Type de contenu" }),
      "PRESENTATION"
    );
    await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "Notre méthode");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Section" }), INGENIERIE);

    await userEvent.click(screen.getByRole("button", { name: "Créer le contenu" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "L'adresse « notre-methode » est déjà utilisée par le contenu « Ingénierie & construction : notre méthode » dans cette section."
    );
    expect(screen.getByRole("textbox", { name: "Titre" })).toHaveValue("Notre méthode");
    expect(await depot.listContenus()).toHaveLength(12);
  });

  it("refuse la création à un rôle sans content.create", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Titre" })).not.toBeInTheDocument();
  });
});

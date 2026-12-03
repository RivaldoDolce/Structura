import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { UTILISATEUR_DEMO } from "@/fixtures/session";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranUtilisateurDetail } from "../ecran-utilisateur-detail";

import type { RoleKey } from "@contracts/roles";
import type { SessionAdmin } from "@/schemas/admin";
import type { AdminRepository } from "@/repositories/admin-repository";

const SYLVIA = "b1c2d3e4-5555-4a5b-8c9d-000000000005";
const GEORGES = "b1c2d3e4-7777-4a5b-8c9d-000000000007";
const CLAUDE = "b1c2d3e4-2222-4a5b-8c9d-000000000002";
const NADINE = "b1c2d3e4-1111-4a5b-8c9d-000000000001";

function afficher(
  id: string,
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  session = sessionPourRole(role)
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={session}>
        <MemoryRouter initialEntries={[`/admin/systeme/utilisateurs/${id}`]}>
          <Routes>
            <Route
              path="/admin/systeme/utilisateurs/:utilisateurId"
              element={<EcranUtilisateurDetail />}
            />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

describe("EcranUtilisateurDetail", () => {
  it("présente l'identité et les repères du compte", async () => {
    afficher(SYLVIA);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Sylvia Ewane" })
    ).toBeVisible();
    expect(screen.getByLabelText(/^Nom/)).toHaveValue("Ewane");
    expect(screen.getByLabelText(/^Téléphone/)).toHaveValue("+237671445566");
    expect(screen.getByRole("link", { name: /Tous les utilisateurs/ })).toHaveAttribute(
      "href",
      "/admin/systeme/utilisateurs"
    );
    expect(screen.getByText("Dernière connexion")).toBeVisible();
  });

  it("enregistre une identité modifiée et met à jour le titre", async () => {
    afficher(SYLVIA);

    const nom = await screen.findByLabelText(/^Nom/);
    fireEvent.change(nom, { target: { value: "Ewane Ngo" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer l’identité" }));

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Identité mise à jour.")
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Sylvia Ewane Ngo" })
    ).toBeVisible();
  });

  it("refuse un nom vide et affiche l'erreur au champ", async () => {
    afficher(SYLVIA);

    const nom = await screen.findByLabelText(/^Nom/);
    fireEvent.change(nom, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer l’identité" }));

    expect(await screen.findByText("Nom requis")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("n'offre aucun changement de rôle à un administrateur", async () => {
    afficher(SYLVIA);

    await screen.findByLabelText(/^Nom/);
    expect(
      screen.getByText(/Votre rôle ne permet pas d’attribuer un rôle/)
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Changer le rôle" })
    ).not.toBeInTheDocument();
  });

  it("explique qu'on ne change pas son propre rôle", async () => {
    afficher(UTILISATEUR_DEMO.id, "SUPER_ADMIN");

    await screen.findByRole("heading", { level: 1, name: "Samuel Talla" });
    expect(
      screen.getByText(/ni changer votre propre rôle/)
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Enregistrer l’identité" })).toBeVisible();
  });

  it("n'édite pas un pair avec un rôle insuffisant", async () => {
    afficher(CLAUDE);

    await screen.findByRole("heading", { level: 1, name: "Claude Ndzana" });
    expect(
      screen.getByText(/Votre rôle ne permet pas d’attribuer un rôle/)
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Enregistrer l’identité" })
    ).not.toBeInTheDocument();
  });

  it("propose au super administrateur les seuls rôles inférieurs", async () => {
    afficher(SYLVIA, "SUPER_ADMIN");

    const selecteur = await screen.findByRole("combobox", { name: "Rôle" });
    expect(
      within(selecteur)
        .getAllByRole("option")
        .map((option) => option.textContent)
    ).toEqual(["Client", "Chef de projet", "Administrateur"]);
  });

  it("change un rôle après confirmation et l'annonce", async () => {
    afficher(SYLVIA, "SUPER_ADMIN");

    const selecteur = await screen.findByRole("combobox", { name: "Rôle" });
    fireEvent.change(selecteur, { target: { value: "CHEF_DE_PROJET" } });
    fireEvent.click(screen.getByRole("button", { name: "Changer le rôle" }));

    const dialogue = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialogue).getByRole("button", { name: "Changer le rôle" })
    );

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Rôle mis à jour : Chef de projet."
      )
    );
    expect(screen.getByRole("combobox", { name: "Rôle" })).toHaveValue(
      "CHEF_DE_PROJET"
    );
  });

  it("révoque un accès après confirmation", async () => {
    afficher(SYLVIA);

    fireEvent.click(
      await screen.findByRole("button", { name: "Révoquer l’accès" })
    );
    const dialogue = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialogue).getByRole("button", { name: "Révoquer l’accès" })
    );

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Accès révoqué pour Sylvia Ewane."
      )
    );
    expect(screen.getByText(/Le compte est révoqué depuis le/)).toBeVisible();
    expect(
      await screen.findByRole("button", { name: "Réactiver l’accès" })
    ).toBeVisible();
  });

  it("rétablit un accès révoqué", async () => {
    afficher(GEORGES);

    fireEvent.click(
      await screen.findByRole("button", { name: "Réactiver l’accès" })
    );
    const dialogue = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialogue).getByRole("button", { name: "Réactiver l’accès" })
    );

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "Accès rétabli pour Georges Essomba."
      )
    );
    expect(screen.getByText(/Le compte est ouvert/)).toBeVisible();
  });

  it("dit qu'un compte est introuvable sans inventer de fiche", async () => {
    afficher("b1c2d3e4-9999-4a5b-8c9d-000000000099");

    expect(await screen.findByText("Utilisateur introuvable")).toBeVisible();
  });

  it("refuse la fiche à un chef de projet", async () => {
    afficher(SYLVIA, "CHEF_DE_PROJET");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
  });

  it("n'offre aucun rôle sur un compte de rang égal", async () => {
    // Nadine Fotso est administratrice comme l'acteur : lecture possible,
    // écriture refusée — mais la raison invoquée est d'abord l'absence de
    // `users.manageRoles`, qui prime sur la hiérarchie.
    afficher(NADINE, "ADMIN");

    await screen.findByRole("heading", { level: 1, name: "Nadine Fotso" });
    expect(screen.getByText(/Votre rôle ne permet pas d’attribuer un rôle/)).toBeVisible();
  });

  it("n'offre aucun rôle sur le sommet de la hiérarchie", async () => {
    // Samuel Talla est l'unique super administrateur : même un pair de même
    // niveau ne peut pas le déclasse — la hiérarchie est strictement
    // descendante, sinon deux comptes pourraient s'effacer l'un l'autre.
    const pair: SessionAdmin = {
      ...sessionPourRole("SUPER_ADMIN"),
      utilisateur: {
        ...UTILISATEUR_DEMO,
        id: CLAUDE,
        prenom: "Claude",
        nom: "Ndzana",
        role: "SUPER_ADMIN",
      },
    };

    afficher(
      UTILISATEUR_DEMO.id,
      "SUPER_ADMIN",
      new MockAdminRepository({ role: "SUPER_ADMIN" }),
      pair
    );

    await screen.findByRole("heading", { level: 1, name: "Samuel Talla" });
    expect(screen.getByText(/niveau égal ou supérieur/)).toBeVisible();
  });
});

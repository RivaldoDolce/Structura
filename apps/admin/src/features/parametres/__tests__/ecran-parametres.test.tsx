import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranParametres } from "../ecran-parametres";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";

function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role })
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={["/admin/systeme/parametres"]}>
          <EcranParametres />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

describe("EcranParametres", () => {
  it("annonce le chargement en gardant le titre", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement des paramètres");
    expect(
      screen.getByRole("heading", { level: 1, name: "Paramètres" })
    ).toBeVisible();
  });

  it("affiche l'identité et les mesures de la plateforme", async () => {
    afficher();

    expect(await screen.findByDisplayValue("Structura")).toBeVisible();
    expect(screen.getByDisplayValue("contact@structura.cm")).toBeVisible();
    expect(screen.getByDisplayValue("Douala")).toBeVisible();

    const mesures = within(screen.getByRole("group", { name: "Mesures" }));
    expect(mesures.getByText("Réponse")).toBeVisible();
    expect(mesures.getByText("24 h")).toBeVisible();
    expect(mesures.getByText("Alertes")).toBeVisible();
  });

  it("enregistre une modification et la consigne au journal", async () => {
    const utilisateur = userEvent.setup();
    const depot = new MockAdminRepository({ role: "ADMIN" });
    afficher("ADMIN", depot);

    const ville = await screen.findByLabelText(/^Ville/);
    await utilisateur.clear(ville);
    await utilisateur.type(ville, "Yaoundé");

    const enregistrer = screen.getByRole("button", {
      name: "Enregistrer les paramètres",
    });
    expect(enregistrer).toBeEnabled();
    await utilisateur.click(enregistrer);

    expect(await screen.findByText(/Paramètres enregistrés/)).toBeVisible();
    await expect(depot.lireParametres()).resolves.toMatchObject({
      identite: { ville: "Yaoundé" },
    });

    const journal = await depot.listerActivite();
    expect(journal[0]).toMatchObject({
      action: "SETTING_CHANGE",
      entite: "Parametre",
      resume: "Paramètres de la plateforme mis à jour",
      nouveau: { "identite.ville": "Yaoundé" },
    });
  });

  it("n'enregistre pas un nom vide et signale le champ", async () => {
    const utilisateur = userEvent.setup();
    const depot = new MockAdminRepository({ role: "ADMIN" });
    afficher("ADMIN", depot);

    const nom = await screen.findByLabelText(/^Nom commercial/);
    await utilisateur.clear(nom);
    await utilisateur.click(
      screen.getByRole("button", { name: "Enregistrer les paramètres" })
    );

    expect(await screen.findByText("Nom commercial requis")).toBeVisible();
    await expect(depot.lireParametres()).resolves.toMatchObject({
      identite: { nomCommercial: "Structura" },
    });
  });

  it("exige un message quand la maintenance est activée", async () => {
    const utilisateur = userEvent.setup();
    const depot = new MockAdminRepository({ role: "ADMIN" });
    afficher("ADMIN", depot);

    await utilisateur.click(
      await screen.findByRole("checkbox", { name: "Activer le mode maintenance" })
    );
    expect(
      screen.getByRole("textbox", { name: /^Message de maintenance/ })
    ).toBeVisible();

    await utilisateur.click(
      screen.getByRole("button", { name: "Enregistrer les paramètres" })
    );

    expect(
      await screen.findByText("Message de maintenance requis (10 caractères minimum)")
    ).toBeVisible();
    await expect(depot.lireParametres()).resolves.toMatchObject({
      exploitation: { maintenance: false },
    });
  });

  it("refuse la lecture à un chef de projet", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
  });
});

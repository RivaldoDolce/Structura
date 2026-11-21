import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranPlans } from "../ecran-plans";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Plan } from "@/schemas/plan";

/**
 * L'écran du catalogue est la file de travail des produits vendus.
 *
 * Trois exigences structurent ces tests : les états non-happy passent avant le
 * happy path, les filtres vivent dans l'adresse et se partagent, et les
 * mutations sont vérifiées sur le dépôt réel — un espion dirait qu'on a appelé
 * le service, pas ce que l'opérateur voit ensuite.
 */
function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = "/admin/catalogue/plans"
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <EcranPlans />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

class DepotSansPlan extends MockAdminRepository {
  override async listPlans(): Promise<Plan[]> {
    return [];
  }
}

class DepotEnPanne extends MockAdminRepository {
  override async listPlans(): Promise<Plan[]> {
    throw new ErreurRepository("INTERNAL", "Panne simulée.");
  }
}

describe("EcranPlans", () => {
  it("annonce le chargement sans faire sauter la structure", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement du catalogue");
  });

  it("présente la file de travail, dernière modification d'abord", async () => {
    afficher();

    const premiere = (await screen.findAllByRole("row"))[1]!;
    expect(within(premiere).getByText("Villa R+1 patio padouk")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(9);
    expect(screen.getByRole("columnheader", { name: "Plan" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Prix" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Ventes" })).toBeVisible();
  });

  it("résume le catalogue dans le cartouche, sans prétendre au site public", async () => {
    afficher();

    expect(await screen.findByText("8 plans")).toBeVisible();
    const mesures = within(screen.getByRole("group", { name: "Mesures" }));
    expect(mesures.getByText("Brouillons")).toBeVisible();
    expect(mesures.getByText("Publiés")).toBeVisible();
    expect(mesures.getByText("Archivés")).toBeVisible();
    expect(mesures.getByText("Ventes")).toBeVisible();
    // Total des ventes du catalogue : celles d'un plan archivé restent
    // réelles, le cartouche ne les efface pas de l'histoire.
    expect(mesures.getByText("26")).toBeVisible();
    expect(screen.getByText(/Le site public n'est pas branché/)).toBeVisible();
  });

  it("lit le statut depuis l'adresse et ne montre que les brouillons", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/catalogue/plans?statut=BROUILLON"
    );

    expect(await screen.findByText("2 sur 8")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getAllByText("Brouillon")).toHaveLength(2);
  });

  it("filtre par recherche et propose de défaire la sélection", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/catalogue/plans?q=terrain"
    );

    expect(await screen.findByRole("link", { name: "Terrain viabilisé Nsimalen" })).toBeVisible();
    expect(
      screen.queryByRole("link", { name: "Villa R+1 patio padouk" })
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Réinitialiser les filtres" }));

    expect(await screen.findByRole("link", { name: "Villa R+1 patio padouk" })).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(9);
  });

  it("explique un vide filtré au lieu de le confondre avec un catalogue vide", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/catalogue/plans?q=introuvable"
    );

    expect(await screen.findByText("Aucun plan ne correspond à ces filtres")).toBeVisible();
    expect(screen.queryByText("Aucun plan pour l'instant")).not.toBeInTheDocument();
  });

  it("explique un catalogue réellement vide et propose la création", async () => {
    afficher("ADMIN", new DepotSansPlan({ role: "ADMIN" }));

    expect(await screen.findByText("Aucun plan pour l'instant")).toBeVisible();
    expect(screen.getByRole("button", { name: "Créer un plan" })).toBeEnabled();
  });

  it("publie un brouillon et le dit dans la région d'annonce", async () => {
    afficher();

    const lien = await screen.findByRole("link", { name: "Villa R+2 Mfou" });
    const ligne = lien.closest("tr")!;

    await userEvent.click(within(ligne).getByRole("button", { name: "Publier" }));

    expect(await screen.findByText("« Villa R+2 Mfou » est publié.")).toBeVisible();

    const ligneMiseAJour = screen
      .getByRole("link", { name: "Villa R+2 Mfou" })
      .closest("tr")!;
    expect(within(ligneMiseAJour).getByText("Publié")).toBeVisible();
  });

  it("archive après confirmation, en énonçant la conséquence", async () => {
    afficher();

    const lien = await screen.findByRole("link", { name: "Villa R+2 Mfou" });
    const ligne = lien.closest("tr")!;

    await userEvent.click(within(ligne).getByRole("button", { name: "Archiver" }));
    expect(screen.getByText(/restera consultable dans la liste/)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Confirmer l'archivage" }));

    expect(
      await screen.findByText(
        "« Villa R+2 Mfou » est archivé : il reste consultable, il n'est plus publiable."
      )
    ).toBeVisible();

    const ligneArchivee = screen.getByText("Villa R+2 Mfou").closest("tr")!;
    expect(within(ligneArchivee).getByText("Archivé")).toBeVisible();
    expect(
      within(ligneArchivee).getByRole("button", { name: "Consulter « Villa R+2 Mfou »" })
    ).toBeVisible();
    expect(within(ligneArchivee).queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();
  });

  it("ne montre que la lecture à un chef de projet", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Villa R+1 patio padouk")).toBeVisible();
    expect(screen.queryByRole("columnheader", { name: "Actions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nouveau plan" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();
  });

  it("distingue un refus de permission d'une panne", async () => {
    afficher("CLIENT");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Réessayer/ })).not.toBeInTheDocument();
  });

  it("propose une relance quand la lecture échoue", async () => {
    afficher("ADMIN", new DepotEnPanne({ role: "ADMIN" }));

    expect(await screen.findByText(/Le service administrateur rencontre un problème/)).toBeVisible();
    expect(screen.getByRole("button", { name: /Réessayer/ })).toBeVisible();
  });
});

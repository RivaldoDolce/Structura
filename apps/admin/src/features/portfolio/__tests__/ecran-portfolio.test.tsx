import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranPortfolio } from "../ecran-portfolio";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { ProjetPortfolio } from "@/schemas/portfolio";

/**
 * L'écran du portfolio est la file de travail des réalisations publiques.
 *
 * Trois exigences structurent ces tests : les états non-happy passent avant le
 * happy path, les filtres vivent dans l'adresse et se partagent, et les
 * mutations sont vérifiées sur le dépôt réel — un espion dirait qu'on a appelé
 * le service, pas ce que l'opérateur voit ensuite.
 */
function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = "/admin/contenu/portfolio"
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <EcranPortfolio />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

/** Dépôt qui répond une liste vide, sans toucher au reste du comportement. */
class DepotSansProjet extends MockAdminRepository {
  override async listProjetsPortfolio(): Promise<ProjetPortfolio[]> {
    return [];
  }
}

/** Dépôt en panne : la lecture échoue, l'écran doit proposer une relance. */
class DepotEnPanne extends MockAdminRepository {
  override async listProjetsPortfolio(): Promise<ProjetPortfolio[]> {
    throw new ErreurRepository("INTERNAL", "Panne simulée.");
  }
}

describe("EcranPortfolio", () => {
  it("annonce le chargement sans faire sauter la structure", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement du portfolio");
  });

  it("présente la file de travail, dernière modification d'abord", async () => {
    afficher();

    const premiere = (await screen.findAllByRole("row"))[1]!;
    expect(within(premiere).getByText("Villa Bastos")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(9);
    expect(screen.getByRole("columnheader", { name: "Projet" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Galerie" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Statut" })).toBeVisible();
  });

  it("résume le portfolio dans le cartouche, sans prétendre au site public", async () => {
    afficher();

    expect(await screen.findByText("8 projets")).toBeVisible();
    const mesures = within(screen.getByRole("group", { name: "Mesures" }));
    expect(mesures.getByText("Brouillons")).toBeVisible();
    expect(mesures.getByText("Publiés")).toBeVisible();
    expect(mesures.getByText("Archivés")).toBeVisible();
    expect(mesures.getByText("Images")).toBeVisible();
    expect(screen.getByText(/Le site public n'est pas branché/)).toBeVisible();
  });

  it("lit le statut depuis l'adresse et ne montre que les brouillons", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/contenu/portfolio?statut=BROUILLON"
    );

    expect(await screen.findByText("2 sur 8")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getAllByText("Brouillon")).toHaveLength(2);
  });

  it("filtre par recherche et propose de défaire la sélection", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/contenu/portfolio?q=villa"
    );

    expect(await screen.findByRole("link", { name: "Villa Bastos" })).toBeVisible();
    expect(screen.queryByRole("link", { name: "Duplex Simbock" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Réinitialiser les filtres" }));

    expect(await screen.findByRole("link", { name: "Duplex Simbock" })).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(9);
  });

  it("explique un vide filtré au lieu de le confondre avec un portfolio vide", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/contenu/portfolio?q=introuvable"
    );

    expect(await screen.findByText("Aucun projet ne correspond à ces filtres")).toBeVisible();
    expect(screen.queryByText("Aucun projet pour l'instant")).not.toBeInTheDocument();
  });

  it("explique un portfolio réellement vide et propose la création", async () => {
    afficher("ADMIN", new DepotSansProjet({ role: "ADMIN" }));

    expect(await screen.findByText("Aucun projet pour l'instant")).toBeVisible();
    expect(screen.getByRole("button", { name: "Créer un projet" })).toBeEnabled();
  });

  it("publie un brouillon et le dit dans la région d'annonce", async () => {
    afficher();

    const lien = await screen.findByRole("link", { name: "Bibliothèque en ébène" });
    const ligne = lien.closest("tr")!;

    await userEvent.click(within(ligne).getByRole("button", { name: "Publier" }));

    expect(await screen.findByText("« Bibliothèque en ébène » est publié.")).toBeVisible();

    const ligneMiseAJour = screen
      .getByRole("link", { name: "Bibliothèque en ébène" })
      .closest("tr")!;
    expect(within(ligneMiseAJour).getByText("Publié")).toBeVisible();
  });

  it("archive après confirmation, en énonçant la conséquence", async () => {
    afficher();

    const lien = await screen.findByRole("link", { name: "Console en iroko" });
    const ligne = lien.closest("tr")!;

    await userEvent.click(within(ligne).getByRole("button", { name: "Archiver" }));
    expect(screen.getByText(/restera consultable dans la liste/)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Confirmer l'archivage" }));

    expect(
      await screen.findByText(
        "« Console en iroko » est archivé : il reste consultable, il n'est plus publiable."
      )
    ).toBeVisible();

    const ligneArchivee = screen.getByText("Console en iroko").closest("tr")!;
    expect(within(ligneArchivee).getByText("Archivé")).toBeVisible();
    expect(
      within(ligneArchivee).getByRole("button", { name: "Consulter « Console en iroko »" })
    ).toBeVisible();
    expect(within(ligneArchivee).queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();
    expect(within(ligneArchivee).queryByRole("button", { name: "Archiver" })).not.toBeInTheDocument();
  });

  it("ne montre que la lecture à un chef de projet", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Villa Bastos")).toBeVisible();
    expect(screen.queryByRole("columnheader", { name: "Actions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nouveau projet" })).not.toBeInTheDocument();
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

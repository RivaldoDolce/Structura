import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranContenus } from "../ecran-contenus";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Contenu } from "@/schemas/contenu";

/**
 * L'écran des contenus est la file de travail éditoriale du site public.
 *
 * Trois exigences structurent ces tests : les états non-happy passent avant
 * le happy path, les filtres vivent dans l'adresse et se partagent, et les
 * mutations sont vérifiées sur le dépôt réel — un espion dirait qu'on a
 * appelé le service, pas ce que l'opérateur voit ensuite.
 */
function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = "/admin/contenus"
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <EcranContenus />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

/** Dépôt qui répond une liste vide, sans toucher au reste du comportement. */
class DepotSansContenu extends MockAdminRepository {
  override async listContenus(): Promise<Contenu[]> {
    return [];
  }
}

/** Dépôt en panne : la lecture échoue, l'écran doit proposer une relance. */
class DepotEnPanne extends MockAdminRepository {
  override async listContenus(): Promise<Contenu[]> {
    throw new ErreurRepository("INTERNAL", "Panne simulée.");
  }
}

describe("EcranContenus", () => {
  it("annonce le chargement sans faire sauter la structure", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement des contenus");
  });

  it("présente la file de travail, dernière modification d'abord", async () => {
    afficher();

    const premiere = (await screen.findAllByRole("row"))[1]!;
    expect(within(premiere).getByText("Ingénierie & construction : notre méthode")).toBeVisible();

    expect(screen.getAllByRole("row")).toHaveLength(13);
    expect(
      screen.getByRole("columnheader", { name: "Contenu" })
    ).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Rattachement" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Publication" })).toBeVisible();
  });

  it("résume la bibliothèque dans le cartouche, sans prétendre au site public", async () => {
    afficher();

    expect(await screen.findByText("12 contenus")).toBeVisible();
    const mesures = within(screen.getByRole("group", { name: "Mesures" }));
    expect(mesures.getByText("Brouillons")).toBeVisible();
    expect(mesures.getByText("Publiés")).toBeVisible();
    expect(mesures.getByText("Archivés")).toBeVisible();
    expect(screen.getByText(/Le site public n'est pas branché/)).toBeVisible();
  });

  it("lit le statut depuis l'adresse et ne montre que les brouillons", async () => {
    afficher("ADMIN", new MockAdminRepository({ role: "ADMIN" }), "/admin/contenus?statut=BROUILLON");

    expect(await screen.findByText("5 sur 12")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(6);
    expect(screen.getAllByText("Brouillon")).toHaveLength(5);
  });

  it("filtre par recherche et propose de défaire la sélection", async () => {
    afficher("ADMIN", new MockAdminRepository({ role: "ADMIN" }), "/admin/contenus?q=ferraillage");

    expect(
      await screen.findByText("Pourquoi un plan de ferraillage précède le coulage")
    ).toBeVisible();
    expect(screen.queryByText("Immobilier : construire et valoriser")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Réinitialiser les filtres" }));

    expect(await screen.findByText("Ingénierie & construction : notre méthode")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(13);
  });

  it("explique un vide filtré au lieu de le confondre avec une bibliothèque vide", async () => {
    afficher("ADMIN", new MockAdminRepository({ role: "ADMIN" }), "/admin/contenus?q=introuvable");

    expect(await screen.findByText("Aucun contenu ne correspond à ces filtres")).toBeVisible();
    expect(screen.queryByText("Aucun contenu pour l'instant")).not.toBeInTheDocument();
  });

  it("publie un brouillon et le dit dans la région d'annonce", async () => {
    afficher();

    const lien = await screen.findByRole("link", { name: "Le béton armé, expliqué simplement" });
    const ligne = lien.closest("tr")!;

    await userEvent.click(within(ligne).getByRole("button", { name: "Publier" }));

    expect(
      await screen.findByText("« Le béton armé, expliqué simplement » est publié.")
    ).toBeVisible();

    const ligneMiseAJour = screen
      .getByRole("link", { name: "Le béton armé, expliqué simplement" })
      .closest("tr")!;
    expect(within(ligneMiseAJour).getByText("Publié")).toBeVisible();
  });

  it("archive après confirmation, en énonçant la conséquence", async () => {
    afficher();

    const lien = await screen.findByRole("link", { name: "Atelier : du bois brut au meuble fini" });
    const ligne = lien.closest("tr")!;

    await userEvent.click(within(ligne).getByRole("button", { name: "Archiver" }));
    expect(screen.getByText(/reste consultable dans la liste/)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Confirmer l'archivage" }));

    expect(
      await screen.findByText(
        "« Atelier : du bois brut au meuble fini » est archivé : il reste consultable, il n'est plus publiable."
      )
    ).toBeVisible();

    const ligneArchivee = screen
      .getByText("Atelier : du bois brut au meuble fini")
      .closest("tr")!;
    expect(within(ligneArchivee).getByText("Archivé")).toBeVisible();
    expect(within(ligneArchivee).queryByRole("button")).not.toBeInTheDocument();
  });

  it("ne montre que la lecture à un chef de projet", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Ingénierie & construction : notre méthode")).toBeVisible();
    expect(screen.queryByRole("columnheader", { name: "Actions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nouveau contenu" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();
  });

  it("distingue un refus de permission d'une panne", async () => {
    afficher("CLIENT");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Réessayer/ })).not.toBeInTheDocument();
  });

  it("propose une relance quand la lecture échoue", async () => {
    afficher("ADMIN", new DepotEnPanne({ role: "ADMIN" }));

    expect(
      await screen.findByText(/Le service administrateur rencontre un problème/)
    ).toBeVisible();
    expect(screen.getByRole("button", { name: /Réessayer/ })).toBeVisible();
  });

  it("ouvre la création quand la bibliothèque est vide", async () => {
    afficher("ADMIN", new DepotSansContenu({ role: "ADMIN" }));

    expect(await screen.findByText("Aucun contenu pour l'instant")).toBeVisible();
    expect(screen.getByRole("button", { name: "Créer un contenu" })).toBeVisible();
  });
});

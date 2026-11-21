import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranEbenisterie } from "../ecran-ebenisterie";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { ProduitEbenisterie } from "@/schemas/ebenisterie";

function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = "/admin/catalogue/ebenisterie"
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <EcranEbenisterie />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

class DepotSansProduit extends MockAdminRepository {
  override async listProduitsEbenisterie(): Promise<ProduitEbenisterie[]> {
    return [];
  }
}

class DepotEnPanne extends MockAdminRepository {
  override async listProduitsEbenisterie(): Promise<ProduitEbenisterie[]> {
    throw new ErreurRepository("INTERNAL", "Panne simulée.");
  }
}

describe("EcranEbenisterie", () => {
  it("annonce le chargement sans faire sauter la structure", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Chargement du catalogue"
    );
  });

  it("présente la file de travail, dernière modification d'abord", async () => {
    afficher();

    await screen.findByRole("row", { name: /Table de réunion/ });
    const lignes = screen.getAllByRole("row");
    expect(lignes.length).toBeGreaterThan(1);
    expect(screen.getByRole("columnheader", { name: "Référence" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Prix" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Ventes" })).toBeVisible();
  });

  it("résume le catalogue dans le cartouche", async () => {
    afficher();

    await screen.findByText("6 produits");
    const mesures = within(screen.getByRole("group", { name: "Mesures" }));
    expect(mesures.getByText("Brouillons")).toBeVisible();
    expect(mesures.getByText("Publiés")).toBeVisible();
    expect(mesures.getByText("Archivés")).toBeVisible();
    expect(mesures.getByText("Ventes")).toBeVisible();
    expect(screen.getByText(/Le site public n'est pas branché/)).toBeVisible();
  });

  it("lit le statut depuis l'adresse et ne montre que les publiés", async () => {
    afficher("ADMIN", new MockAdminRepository({ role: "ADMIN" }), "/admin/catalogue/ebenisterie?statut=PUBLIE");

    await screen.findByText("3 sur 6");
    expect(screen.getByRole("row", { name: /Table de réunion/ })).toBeVisible();
    expect(screen.queryByRole("row", { name: /Lit à cadre massif/ })).not.toBeInTheDocument();
  });

  it("explique un vide filtré au lieu de le confondre avec un catalogue vide", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/catalogue/ebenisterie?q=introuvable"
    );

    expect(await screen.findByText("Aucun produit ne correspond à ces filtres")).toBeVisible();
    expect(screen.queryByText("Aucun produit pour l'instant")).not.toBeInTheDocument();
  });

  it("explique un catalogue réellement vide et propose la création", async () => {
    afficher("ADMIN", new DepotSansProduit({ role: "ADMIN" }));

    expect(await screen.findByText("Aucun produit pour l'instant")).toBeVisible();
    expect(screen.getByRole("button", { name: "Créer un produit" })).toBeEnabled();
  });

  it("ne montre que la lecture à un chef de projet", async () => {
    afficher("CHEF_DE_PROJET");

    await screen.findByRole("row", { name: /Table de réunion/ });
    expect(screen.queryByRole("columnheader", { name: "Actions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nouveau produit" })).not.toBeInTheDocument();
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
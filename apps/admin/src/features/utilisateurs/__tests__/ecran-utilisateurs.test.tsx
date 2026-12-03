import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranUtilisateurs } from "../ecran-utilisateurs";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { UtilisateurGestion } from "@/schemas/utilisateurs";

function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = "/admin/systeme/utilisateurs"
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <EcranUtilisateurs />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

class DepotSansUtilisateur extends MockAdminRepository {
  override async listUtilisateurs(): Promise<UtilisateurGestion[]> {
    return [];
  }
}

class DepotEnPanne extends MockAdminRepository {
  override async listUtilisateurs(): Promise<UtilisateurGestion[]> {
    throw new ErreurRepository("INTERNAL", "Panne simulée.");
  }
}

describe("EcranUtilisateurs", () => {
  it("annonce le chargement en gardant le titre", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement des utilisateurs");
    expect(
      screen.getByRole("heading", { level: 1, name: "Utilisateurs" })
    ).toBeVisible();
  });

  it("liste les comptes par autorité et résume l'annuaire", async () => {
    afficher();

    expect(
      await screen.findByRole("columnheader", { name: "Utilisateur" })
    ).toBeVisible();

    const lignes = screen.getAllByRole("row");
    expect(lignes).toHaveLength(9);
    // Tri par autorité puis par nom : sous une session administrateur, Samuel
    // (le sommet de l'annuaire) est ramené au rang de la session et Nadine ouvre la
    // liste des administrateurs.
    expect(lignes[1]).toHaveTextContent("Nadine Fotso");

    const mesures = within(screen.getByRole("group", { name: "Mesures" }));
    expect(mesures.getByText("Actifs")).toBeVisible();
    expect(mesures.getByText("6")).toBeVisible();
    expect(mesures.getByText("Invités")).toBeVisible();
    expect(mesures.getByText("Révoqués")).toBeVisible();
  });

  it("lit le rôle dans l'adresse et ne montre que les clients", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/systeme/utilisateurs?role=CLIENT"
    );

    expect(await screen.findByText("3 sur 8")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.getByText("Sylvia Ewane")).toBeVisible();
    expect(screen.queryByText("Nadine Fotso")).not.toBeInTheDocument();
  });

  it("cherche dans l'adresse et distingue un vide filtré", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/systeme/utilisateurs?q=Georges"
    );

    expect(await screen.findByText("1 sur 8")).toBeVisible();
    expect(screen.getByText("Georges Essomba")).toBeVisible();
  });

  it("explique un vide filtré sans le confondre avec un annuaire vide", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/systeme/utilisateurs?q=introuvable"
    );

    expect(
      await screen.findByText("Aucun compte ne correspond à ces filtres")
    ).toBeVisible();
    expect(screen.queryByText("Aucun compte pour l’instant")).not.toBeInTheDocument();
  });

  it("explique un annuaire réellement vide sans inventer de création", async () => {
    afficher("ADMIN", new DepotSansUtilisateur({ role: "ADMIN" }));

    expect(await screen.findByText("Aucun compte pour l’instant")).toBeVisible();
    expect(
      screen.queryByRole("link", { name: /créer|inviter/i })
    ).not.toBeInTheDocument();
  });

  it("montre une erreur de service avec une relance", async () => {
    afficher("ADMIN", new DepotEnPanne({ role: "ADMIN" }));

    expect(await screen.findByText("Le service ne répond pas")).toBeVisible();
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeVisible();
  });

  it("refuse la lecture à un chef de projet", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
  });

  it("relie chaque compte à sa fiche par un lien nommé", async () => {
    afficher();

    const lien = await screen.findByRole("link", {
      name: "Ouvrir le compte de Nadine Fotso",
    });
    expect(lien).toHaveAttribute(
      "href",
      "/admin/systeme/utilisateurs/b1c2d3e4-1111-4a5b-8c9d-000000000001"
    );
  });
});

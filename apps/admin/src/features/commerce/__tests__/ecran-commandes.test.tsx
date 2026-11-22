import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranCommandes } from "../ecran-commandes";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Commande } from "@/schemas/commerce";

/**
 * L’écran Commandes est un poste de supervision financière : il montre les
 * commandes, résume les statuts et n’offre que les transitions autorisées.
 * Les tests passent par le dépôt réel, pas par un espion d’appel.
 */
function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = "/admin/commandes"
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <EcranCommandes />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

class DepotSansCommande extends MockAdminRepository {
  override async listCommandes(): Promise<Commande[]> {
    return [];
  }
}

class DepotEnPanne extends MockAdminRepository {
  override async listCommandes(): Promise<Commande[]> {
    throw new ErreurRepository("INTERNAL", "Panne simulée.");
  }
}

describe("EcranCommandes", () => {
  it("annonce le chargement sans faire sauter la structure", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement des commandes");
    expect(
      screen.getByRole("heading", { level: 1, name: "Commandes" })
    ).toBeVisible();
  });

  it("présente les commandes et résume les statuts", async () => {
    afficher();

    expect(
      await screen.findByRole("columnheader", { name: "Référence" })
    ).toBeVisible();
    expect(screen.getByText("6 commandes")).toBeVisible();

    const mesures = within(screen.getByRole("group", { name: "Mesures" }));
    expect(mesures.getByText("En attente")).toBeVisible();
    expect(mesures.getByText("Payées")).toBeVisible();
    expect(mesures.getByText("Livrées")).toBeVisible();
    expect(mesures.getByText("Encaissé")).toBeVisible();
    expect(screen.getByText(/Les montants encaissés sont recalculés/)).toBeVisible();
  });

  it("lit le statut depuis l’adresse et ne montre que les commandes en attente", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/commandes?statut=EN_ATTENTE"
    );

    expect(await screen.findByText("2 sur 6")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(3);
  });

  it("explique un vide filtré au lieu de le confondre avec un module vide", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/commandes?q=introuvable"
    );

    expect(
      await screen.findByText("Aucune commande ne correspond à ces filtres")
    ).toBeVisible();
    expect(screen.queryByText("Aucune commande pour l’instant")).not.toBeInTheDocument();
  });

  it("explique une file réellement vide sans inventer de création", async () => {
    afficher("ADMIN", new DepotSansCommande({ role: "ADMIN" }));

    expect(await screen.findByText("Aucune commande pour l’instant")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /créer une commande/i })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voir les paiements" })).toBeEnabled();
  });

  it("affiche une erreur de lecture avec une relance", async () => {
    afficher("ADMIN", new DepotEnPanne({ role: "ADMIN" }));

    expect(await screen.findByText(/problème/i)).toBeVisible();
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeEnabled();
  });

  it("livre une commande payée et met à jour la ligne sans recharger", async () => {
    afficher();

    const ligne = (await screen.findByText("CMD-2026-001")).closest("tr")!;
    await userEvent.click(within(ligne).getByRole("button", { name: "Livrer" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer la livraison" })
    );

    expect(await screen.findByRole("status")).toHaveTextContent("est livrée");
    expect(await within(ligne).findByText("Livrée")).toBeVisible();
    expect(within(ligne).queryByRole("button", { name: "Livrer" })).not.toBeInTheDocument();
  });

  it("refuse l’écran à un chef de projet, qui n’a aucun accès financier", async () => {
    afficher("CHEF_DE_PROJET");

    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeVisible();
  });
});

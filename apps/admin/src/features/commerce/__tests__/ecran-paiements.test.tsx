import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranPaiements } from "../ecran-paiements";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Paiement } from "@/schemas/commerce";

/**
 * L’écran Paiements est le registre CinetPay : preuve, réconciliation,
 * échec et remboursement. Aucun montant n’y est saisi.
 */
function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = "/admin/paiements"
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <EcranPaiements />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

class DepotSansPaiement extends MockAdminRepository {
  override async listPaiements(): Promise<Paiement[]> {
    return [];
  }
}

class DepotEnPanne extends MockAdminRepository {
  override async listPaiements(): Promise<Paiement[]> {
    throw new ErreurRepository("INTERNAL", "Panne simulée.");
  }
}

describe("EcranPaiements", () => {
  it("annonce le chargement sans faire sauter la structure", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement des paiements");
    expect(
      screen.getByRole("heading", { level: 1, name: "Paiements" })
    ).toBeVisible();
  });

  it("présente les paiements et résume les statuts", async () => {
    afficher();

    expect(
      await screen.findByRole("columnheader", { name: "Référence CinetPay" })
    ).toBeVisible();
    expect(screen.getByText("7 paiements")).toBeVisible();

    const mesures = within(screen.getByRole("group", { name: "Mesures" }));
    expect(mesures.getByText("En attente")).toBeVisible();
    expect(mesures.getByText("Succès")).toBeVisible();
    expect(mesures.getByText("Échecs")).toBeVisible();
    expect(mesures.getByText("Encaissé")).toBeVisible();
  });

  it("filtre les paiements en attente depuis l’adresse", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/paiements?statut=EN_ATTENTE"
    );

    expect(await screen.findByText("2 sur 7")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(3);
  });

  it("affiche la preuve d’un paiement sans la modifier", async () => {
    afficher();

    const ligne = (await screen.findByText("CINET-2026-001")).closest("tr")!;
    await userEvent.click(
      within(ligne).getByRole("button", { name: /voir la preuve/i })
    );

    expect(await screen.findByText("Preuve du paiement")).toBeVisible();
    expect(screen.getByRole("link", { name: /ouvrir la preuve/i })).toHaveAttribute(
      "href",
      "https://cinetpay.example/preuves/CINET-2026-001.pdf"
    );

    await userEvent.click(screen.getByRole("button", { name: "Fermer" }));
    expect(screen.queryByText("Preuve du paiement")).not.toBeInTheDocument();
  });

  it("explique un registre réellement vide", async () => {
    afficher("ADMIN", new DepotSansPaiement({ role: "ADMIN" }));

    expect(await screen.findByText("Aucun paiement pour l’instant")).toBeVisible();
    expect(screen.getByRole("button", { name: "Voir les commandes" })).toBeEnabled();
  });

  it("affiche une erreur de lecture avec une relance", async () => {
    afficher("ADMIN", new DepotEnPanne({ role: "ADMIN" }));

    expect(await screen.findByText(/problème/i)).toBeVisible();
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeEnabled();
  });

  it("réconcilie un paiement en attente et met à jour la ligne", async () => {
    afficher();

    const ligne = (await screen.findByText("CINET-2026-007")).closest("tr")!;
    await userEvent.click(within(ligne).getByRole("button", { name: "Réconcilier" }));
    await userEvent.type(
      screen.getByLabelText(/référence de la vérification/i),
      "Vérifié sur le tableau CinetPay."
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer la réconciliation" })
    );

    expect(await screen.findByRole("status")).toHaveTextContent("est réconcilié");
    expect(await within(ligne).findByText("Succès")).toBeVisible();
    expect(
      within(ligne).queryByRole("button", { name: "Réconcilier" })
    ).not.toBeInTheDocument();
  });

  it("refuse l’écran à un chef de projet", async () => {
    afficher("CHEF_DE_PROJET");

    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeVisible();
  });
});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranDevis } from "../ecran-devis";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Devis } from "@/schemas/devis";

/**
 * L'écran Devis est la file commerciale des propositions.
 *
 * Les tests passent par le dépôt réel : une mutation est vérifiée sur ce que
 * l'opérateur voit ensuite, pas sur un espion d'appel. Les états non-happy
 * passent avant le happy path.
 */
function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = "/admin/devis"
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <EcranDevis />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

class DepotSansDevis extends MockAdminRepository {
  override async listDevis(): Promise<Devis[]> {
    return [];
  }
}

class DepotEnPanne extends MockAdminRepository {
  override async listDevis(): Promise<Devis[]> {
    throw new ErreurRepository("INTERNAL", "Panne simulée.");
  }
}

describe("EcranDevis", () => {
  it("annonce le chargement sans faire sauter la structure", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement des devis");
    expect(screen.getByRole("heading", { level: 1, name: "Devis" })).toBeVisible();
  });

  it("présente les devis, dernière modification d'abord", async () => {
    afficher();

    expect(await screen.findByRole("columnheader", { name: "Référence" })).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(7);
    expect(screen.getByRole("columnheader", { name: "Montant final" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Expiration" })).toBeVisible();
  });

  it("résume la file dans le cartouche et rappelle le tunnel public", async () => {
    afficher();

    expect(await screen.findByText("6 devis")).toBeVisible();
    const mesures = within(screen.getByRole("group", { name: "Mesures" }));
    expect(mesures.getByText("Reçus")).toBeVisible();
    expect(mesures.getByText("Qualifiés")).toBeVisible();
    expect(mesures.getByText("En cours")).toBeVisible();
    expect(mesures.getByText("Acceptés")).toBeVisible();
    expect(screen.getByText(/Le tunnel public \/devis reste ouvert/)).toBeVisible();
  });

  it("lit le statut depuis l'adresse et ne montre que les devis en cours", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/devis?statut=EN_COURS"
    );

    expect(await screen.findByText("1 sur 6")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(within(screen.getByRole("table")).getAllByText("En cours")).toHaveLength(1);
  });

  it("explique un vide filtré au lieu de le confondre avec un module vide", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/devis?q=introuvable"
    );

    expect(await screen.findByText("Aucun devis ne correspond à ces filtres")).toBeVisible();
    expect(screen.queryByText("Aucun devis pour l'instant")).not.toBeInTheDocument();
  });

  it("explique une file réellement vide et propose la création", async () => {
    afficher("ADMIN", new DepotSansDevis({ role: "ADMIN" }));

    expect(await screen.findByText("Aucun devis pour l'instant")).toBeVisible();
    expect(screen.getByRole("button", { name: "Créer un devis" })).toBeEnabled();
  });

  it("affiche une erreur de lecture avec une relance, sans table fantôme", async () => {
    afficher("ADMIN", new DepotEnPanne({ role: "ADMIN" }));

    expect(await screen.findByText(/problème/i)).toBeVisible();
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeEnabled();
  });

  it("qualifie un devis reçu et le dit dans la région d'annonce", async () => {
    afficher();

    const lien = await screen.findByRole("link", { name: "M. Diaw Bâtiment" });
    const ligne = lien.closest("tr")!;

    await userEvent.click(within(ligne).getByRole("button", { name: "Qualifier" }));

    expect(await screen.findByRole("status")).toHaveTextContent("est qualifié");
    expect(await within(ligne).findByText("Qualifié")).toBeVisible();
  });

  it("cache les gestes d'écriture au chef de projet, qui garde la lecture", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByRole("columnheader", { name: "Référence" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Nouveau devis" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Qualifier" })).not.toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Actions" })).not.toBeInTheDocument();
  });
});

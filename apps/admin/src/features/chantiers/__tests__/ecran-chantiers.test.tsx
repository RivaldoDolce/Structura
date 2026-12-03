import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranChantiers } from "../ecran-chantiers";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { Chantier } from "@/schemas/chantier";

/** Liste de supervision : lecture, filtres et états non-happy. */
function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = "/admin/chantiers"
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <EcranChantiers />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

class DepotSansChantier extends MockAdminRepository {
  override async listChantiers(): Promise<Chantier[]> {
    return [];
  }
}

class DepotEnPanne extends MockAdminRepository {
  override async listChantiers(): Promise<Chantier[]> {
    throw new ErreurRepository("INTERNAL", "Panne simulée.");
  }
}

describe("EcranChantiers", () => {
  it("annonce le chargement sans faire sauter la structure", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement des chantiers");
    expect(
      screen.getByRole("heading", { level: 1, name: "Chantiers" })
    ).toBeVisible();
  });

  it("présente les chantiers et résume la supervision", async () => {
    afficher();

    expect(
      await screen.findByRole("columnheader", { name: "Référence" })
    ).toBeVisible();
    expect(screen.getByText("5 chantiers")).toBeVisible();

    const mesures = within(screen.getByRole("group", { name: "Mesures" }));
    expect(mesures.getByText("En cours")).toBeVisible();
    expect(mesures.getByText("Livrés")).toBeVisible();
    expect(mesures.getByText("Avancement moyen")).toBeVisible();
    expect(mesures.getByText("Budget suivi")).toBeVisible();
    // Le chantier se lit deux fois : en carte sur téléphone, en ligne de
    // tableau sur desktop. Le test nomme la forme qu'il regarde.
    expect(within(screen.getByRole("table")).getByText("Villa R+1 — Biyem-Assi")).toBeVisible();
  });

  it("lit la phase depuis l’adresse et ne montre que les chantiers livrés", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/chantiers?phase=LIVRAISON"
    );

    expect(await screen.findByText("1 sur 5")).toBeVisible();
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(within(screen.getByRole("table")).getByText("Villa 4 chambres — Odza")).toBeVisible();
  });

  it("explique un vide filtré au lieu de le confondre avec un module vide", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/chantiers?q=introuvable"
    );

    expect(
      await screen.findByText("Aucun chantier ne correspond à ces filtres")
    ).toBeVisible();
    expect(
      screen.queryByText("Aucun chantier pour l’instant")
    ).not.toBeInTheDocument();
  });

  it("explique une liste réellement vide sans inventer de création", async () => {
    afficher("ADMIN", new DepotSansChantier({ role: "ADMIN" }));

    expect(
      await screen.findByText("Aucun chantier pour l’instant")
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /créer un chantier/i })
    ).not.toBeInTheDocument();
  });

  it("affiche une erreur de lecture avec une relance", async () => {
    afficher("ADMIN", new DepotEnPanne({ role: "ADMIN" }));

    expect(await screen.findByText(/problème/i)).toBeVisible();
    expect(screen.getByRole("button", { name: "Réessayer" })).toBeEnabled();
  });

  it("refuse l’écran à un client, qui n’a aucun accès aux chantiers", async () => {
    afficher("CLIENT");

    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeVisible();
  });
});

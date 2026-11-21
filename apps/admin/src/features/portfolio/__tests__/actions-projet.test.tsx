import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PROJETS_PORTFOLIO_DEMO } from "@/fixtures/projets-portfolio";

import { ActionsProjet } from "../actions-projet";
import { capacitesPortfolio } from "../capacites";

import type { RoleKey } from "@contracts/roles";
import type { ActionsProjets } from "../use-projets-ecran";
import type { ProjetPortfolio } from "@/schemas/portfolio";

/**
 * Une action impossible ne s'affiche pas : elle est désactivée avec son motif.
 * Ce qui retire une fiche du statut publié se confirme ; publier s'exécute
 * directement, la ligne montrant déjà ce qui sera publié.
 */
const VILLA = PROJETS_PORTFOLIO_DEMO[0]!;
const BIBLIOTHEQUE = PROJETS_PORTFOLIO_DEMO[4]!;
const CONSOLE = PROJETS_PORTFOLIO_DEMO[6]!;
const CHAMBRE = PROJETS_PORTFOLIO_DEMO[5]!;

function actions(): ActionsProjets {
  return {
    publier: vi.fn(async () => {}),
    depublier: vi.fn(async () => {}),
    archiver: vi.fn(async () => {}),
  };
}

function afficher(projet: ProjetPortfolio, role: RoleKey = "ADMIN", gestes = actions()) {
  render(
    <ActionsProjet projet={projet} capacites={capacitesPortfolio(role)} actions={gestes} />
  );

  return gestes;
}

describe("ActionsProjet", () => {
  it("n'offre aucun geste sur un projet archivé", () => {
    afficher(CHAMBRE);

    expect(screen.getByText("—")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("publie un brouillon complet sans confirmation", async () => {
    const gestes = afficher(BIBLIOTHEQUE);

    const publier = screen.getByRole("button", { name: "Publier" });
    expect(publier).toBeEnabled();
    await userEvent.click(publier);

    expect(gestes.publier).toHaveBeenCalledWith(BIBLIOTHEQUE);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("désactive Publier sans couverture et affiche le motif", () => {
    afficher({ ...CONSOLE, couvertureMediaId: null });

    const publier = screen.getByRole("button", { name: "Publier" });
    expect(publier).toBeDisabled();
    expect(publier).toHaveAttribute(
      "title",
      "Choisissez une couverture : la carte du portfolio ne peut pas s'afficher sans image."
    );
  });

  it("confirme la dépublication avant d'agir", async () => {
    const gestes = afficher(VILLA);

    await userEvent.click(screen.getByRole("button", { name: "Dépublier" }));
    expect(screen.getByText("Dépublier « Villa Bastos » ?")).toBeVisible();
    expect(gestes.depublier).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Confirmer la dépublication" }));
    expect(gestes.depublier).toHaveBeenCalledWith(VILLA);
  });

  it("confirme l'archivage et énonce qu'aucune restauration n'existe", async () => {
    const gestes = afficher(CONSOLE);

    await userEvent.click(screen.getByRole("button", { name: "Archiver" }));
    expect(screen.getByText("Archiver « Console en iroko » ?")).toBeVisible();
    expect(screen.getByText(/Aucune restauration n'est proposée/)).toBeVisible();
    expect(gestes.archiver).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Confirmer l'archivage" }));
    expect(gestes.archiver).toHaveBeenCalledWith(CONSOLE);
  });

  it("ferme la confirmation sans agir", async () => {
    const gestes = afficher(VILLA);

    await userEvent.click(screen.getByRole("button", { name: "Dépublier" }));
    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByText("Dépublier « Villa Bastos » ?")).not.toBeInTheDocument();
    expect(gestes.depublier).not.toHaveBeenCalled();
  });

  it("n'affiche aucun geste à un lecteur", () => {
    afficher(VILLA, "CHEF_DE_PROJET");

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

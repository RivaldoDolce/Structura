import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ActionsContenu } from "../actions-contenu";

import type { CapacitesContenus } from "../capacites";
import type { ActionsContenus } from "../use-contenus-ecran";
import type { Contenu } from "@/schemas/contenu";

const SECTION = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";

function contenu(partiel: Partial<Contenu> = {}): Contenu {
  return {
    id: "0c1e2d3a-0001-4b5c-8d9e-000000000001",
    sectionId: SECTION,
    categorieId: null,
    type: "ARTICLE",
    slug: "plan-de-ferraillage",
    titre: "Pourquoi un plan de ferraillage",
    extrait: null,
    contenu: null,
    couvertureMediaId: null,
    statut: "BROUILLON",
    publieLe: null,
    seoTitre: null,
    seoDescription: null,
    creeLe: "2026-09-01T08:00:00.000Z",
    misAJourLe: "2026-09-10T08:00:00.000Z",
    supprimeLe: null,
    ...partiel,
  };
}

const CAPACITES: CapacitesContenus = {
  lire: true,
  creer: true,
  modifier: true,
  publier: true,
  archiver: true,
};

function actions(): ActionsContenus {
  return {
    publier: vi.fn(async () => undefined),
    depublier: vi.fn(async () => undefined),
    archiver: vi.fn(async () => undefined),
  };
}

function afficher(cible: Contenu, capacites: CapacitesContenus = CAPACITES) {
  const gestes = actions();
  render(<ActionsContenu contenu={cible} capacites={capacites} actions={gestes} />);
  return gestes;
}

/**
 * Une ligne de contenu n'offre que les gestes permis, et confirme ceux qui
 * retirent la page du site public. Publier, lui, s'exécute directement : la
 * ligne montre déjà ce qui va être publié.
 */
describe("ActionsContenu", () => {
  it("publie directement un brouillon", async () => {
    const gestes = afficher(contenu());

    await userEvent.click(screen.getByRole("button", { name: "Publier" }));

    expect(gestes.publier).toHaveBeenCalledWith(contenu());
  });

  it("confirme la dépublication avant de la faire", async () => {
    const cible = contenu({
      statut: "PUBLIE",
      publieLe: "2026-09-12T08:00:00.000Z",
    });
    const gestes = afficher(cible);

    await userEvent.click(screen.getByRole("button", { name: "Dépublier" }));
    expect(screen.getByText(/repassera en brouillon/)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Confirmer la dépublication" }));

    expect(gestes.depublier).toHaveBeenCalledWith(cible);
  });

  it("confirme l'archivage en énonçant sa conséquence", async () => {
    const gestes = afficher(contenu());

    await userEvent.click(screen.getByRole("button", { name: "Archiver" }));
    expect(screen.getByText(/reste consultable dans la liste/)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Confirmer l'archivage" }));

    expect(gestes.archiver).toHaveBeenCalledWith(contenu());
  });

  it("n'offre aucune action sur un contenu archivé", () => {
    afficher(
      contenu({
        statut: "ARCHIVE",
        supprimeLe: "2026-10-01T08:00:00.000Z",
      })
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("—")).toBeVisible();
  });

  it("n'affiche que les gestes autorisés par le rôle", () => {
    afficher(contenu(), {
      lire: true,
      creer: false,
      modifier: false,
      publier: false,
      archiver: false,
    });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

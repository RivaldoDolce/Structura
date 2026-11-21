import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { CATEGORIES_DEMO } from "@/fixtures/categories";
import { MEDIAS_DEMO } from "@/fixtures/medias";
import { PROJETS_PORTFOLIO_DEMO } from "@/fixtures/projets-portfolio";
import { SECTIONS_DEMO } from "@/fixtures/sections";

import { capacitesPortfolio } from "../capacites";
import { TableProjets } from "../table-projets";

import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { ProjetPortfolio } from "@/schemas/portfolio";
import type { ActionsProjets } from "../use-projets-ecran";

/**
 * La table est une file de travail : elle montre la couverture, le
 * rattachement, la galerie et le statut, et n'offre que les gestes permis. Un
 * lecteur sans droit d'écriture ne doit voir ni colonne d'actions ni lien
 * d'édition — un bouton qui mène à un refus apprend à ne plus croire aux
 * boutons.
 */
const REFERENCES: ReferencesEditoriales = {
  sections: [...SECTIONS_DEMO],
  categoriesParId: new Map(CATEGORIES_DEMO.map((categorie) => [categorie.id, categorie])),
  categoriesParSection: new Map(
    SECTIONS_DEMO.map((section) => [
      section.id,
      CATEGORIES_DEMO.filter((categorie) => categorie.sectionId === section.id),
    ])
  ),
  sectionsParId: new Map(SECTIONS_DEMO.map((section) => [section.id, section])),
};

const ACTIONS: ActionsProjets = {
  publier: vi.fn(async () => {}),
  depublier: vi.fn(async () => {}),
  archiver: vi.fn(async () => {}),
};

function afficher(
  projets: readonly ProjetPortfolio[] = PROJETS_PORTFOLIO_DEMO,
  role: "ADMIN" | "CHEF_DE_PROJET" = "ADMIN",
  entree = "/admin/contenu/portfolio",
  medias = MEDIAS_DEMO
) {
  const capacites = capacitesPortfolio(role);

  return render(
    <MemoryRouter initialEntries={[entree]}>
      <TableProjets
        projets={[...projets]}
        references={REFERENCES}
        medias={medias}
        capacites={capacites}
        actions={ACTIONS}
        colonneActions={capacites.modifier || capacites.publier || capacites.archiver}
      />
    </MemoryRouter>
  );
}

describe("TableProjets", () => {
  it("présente les colonnes de la file de travail", () => {
    afficher();

    expect(screen.getByRole("columnheader", { name: "Projet" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Rattachement" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Lieu / année" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Galerie" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Statut" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Modifié le" })).toBeVisible();
    expect(screen.getByRole("columnheader", { name: "Actions" })).toBeVisible();
  });

  it("projette le rattachement et la galerie depuis les données réelles", () => {
    afficher();

    const ligne = screen.getByRole("link", { name: "Villa Bastos" }).closest("tr")!;
    expect(within(ligne).getByText("Immobilier")).toBeVisible();
    expect(within(ligne).getByText("Sans catégorie")).toBeVisible();
    expect(within(ligne).getByText("—")).toBeVisible();
    expect(within(ligne).getByText("Publié")).toBeVisible();

    const duplex = screen.getByRole("link", { name: "Duplex Simbock" }).closest("tr")!;
    expect(within(duplex).getByText("1 image")).toBeVisible();
  });

  it("transporte la recherche et les filtres dans le lien d'édition", () => {
    afficher(PROJETS_PORTFOLIO_DEMO, "ADMIN", "/admin/contenu/portfolio?statut=BROUILLON");

    expect(screen.getByRole("link", { name: "Villa Bastos" })).toHaveAttribute(
      "href",
      "/admin/contenu/portfolio/0f1e2d3a-0001-4c5d-8e9f-000000000001?statut=BROUILLON"
    );
  });

  it("ne montre aucune action à un lecteur", () => {
    afficher(PROJETS_PORTFOLIO_DEMO, "CHEF_DE_PROJET");

    expect(screen.queryByRole("columnheader", { name: "Actions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Villa Bastos" })).not.toBeInTheDocument();
    expect(screen.getByText("Villa Bastos")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Nouveau projet" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();
  });

  it("offre la consultation d'un projet archivé, sans mutation", () => {
    afficher();

    const ligne = screen.getByText("Chambre en bubinga").closest("tr")!;
    expect(within(ligne).getByRole("link", { name: "Chambre en bubinga" })).toHaveAttribute(
      "href",
      "/admin/contenu/portfolio/0f1e2d3a-0006-4c5d-8e9f-000000000006"
    );
    expect(
      within(ligne).getByRole("button", { name: "Consulter « Chambre en bubinga »" })
    ).toBeVisible();
    expect(within(ligne).getByText("Archivé")).toBeVisible();
    expect(within(ligne).queryByRole("button", { name: /Modifier/ })).not.toBeInTheDocument();
    expect(within(ligne).queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();
    expect(within(ligne).queryByRole("button", { name: "Archiver" })).not.toBeInTheDocument();
  });

  it("désactive Publier quand la couverture manque, avec le motif", () => {
    const sansCouverture: ProjetPortfolio = {
      ...PROJETS_PORTFOLIO_DEMO[6]!,
      couvertureMediaId: null,
    };
    afficher([sansCouverture]);

    const bouton = screen.getByRole("button", { name: "Publier" });
    expect(bouton).toBeDisabled();
    expect(bouton).toHaveAttribute(
      "title",
      "Choisissez une couverture : la carte du portfolio ne peut pas s'afficher sans image."
    );
  });

  it("dit qu'une couverture n'est pas consultable sans la médiathèque", () => {
    afficher(PROJETS_PORTFOLIO_DEMO, "ADMIN", "/admin/contenu/portfolio", []);

    expect(screen.getAllByLabelText("Couverture non consultable").length).toBeGreaterThan(0);
  });
});

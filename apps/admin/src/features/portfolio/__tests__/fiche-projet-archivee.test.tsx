import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CATEGORIES_DEMO } from "@/fixtures/categories";
import { CONTENUS_DEMO } from "@/fixtures/contenus";
import { MEDIAS_DEMO } from "@/fixtures/medias";
import { PROJETS_PORTFOLIO_DEMO } from "@/fixtures/projets-portfolio";
import { SECTIONS_DEMO } from "@/fixtures/sections";

import { FicheProjetArchivee } from "../fiche-projet-archivee";

import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { ProjetPortfolio } from "@/schemas/portfolio";

/**
 * Un archivage doux ne rend pas le travail illisible. La fiche montre le
 * récit, les images, les contenus associés et les dates, mais aucun geste :
 * ni édition, ni publication, ni restauration. Un formulaire désactivé
 * laisserait croire à une permission manquante.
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

const CHAMBRE = PROJETS_PORTFOLIO_DEMO[5]!;

function afficher(projet: ProjetPortfolio = CHAMBRE, onRetour = vi.fn()) {
  render(
    <FicheProjetArchivee
      projet={projet}
      references={REFERENCES}
      medias={MEDIAS_DEMO}
      contenus={CONTENUS_DEMO}
      onRetour={onRetour}
    />
  );

  return { onRetour };
}

describe("FicheProjetArchivee", () => {
  it("montre le récit, le rattachement et les faits du projet", () => {
    afficher();

    expect(screen.getByText("Récit")).toBeVisible();
    expect(screen.getByText(CHAMBRE.resume)).toBeVisible();
    expect(screen.getByText(CHAMBRE.description!)).toBeVisible();
    expect(screen.getByText("Ébénisterie d'art")).toBeVisible();
    expect(screen.getByText("Sans catégorie")).toBeVisible();
    expect(screen.getByText("Atelier, Yaoundé")).toBeVisible();
    expect(screen.getByText("2022")).toBeVisible();
    expect(screen.getByText("/chambre-bubinga")).toBeVisible();
    expect(screen.getByAltText(/Lit à cadre massif en bubinga/)).toBeVisible();
  });

  it("montre les contenus associés et les dates d'archivage", () => {
    afficher();

    expect(screen.getByText("Contenus associés")).toBeVisible();
    expect(screen.getByText("Choisir son essence : padouk, iroko, bubinga")).toBeVisible();
    expect(screen.getByText("Archivé le")).toBeVisible();
    expect(screen.getByText(/Un projet archivé ne se modifie plus/)).toBeVisible();
    expect(screen.getByText("Archivé")).toBeVisible();
  });

  it("dit qu'une galerie est vide sans inventer d'image", () => {
    afficher();

    expect(screen.getByText("Galerie")).toBeVisible();
    expect(screen.getByText("Aucune image dans la galerie.")).toBeVisible();
  });

  it("affiche les images d'une galerie existante, dans l'ordre", () => {
    const avecGalerie: ProjetPortfolio = {
      ...CHAMBRE,
      galerie: [MEDIAS_DEMO[1]!.id, MEDIAS_DEMO[2]!.id],
    };
    afficher(avecGalerie);

    const galerie = screen.getByRole("region", { name: "Galerie" });
    expect(within(galerie).getByText("01")).toBeVisible();
    expect(within(galerie).getByText("02")).toBeVisible();
    expect(screen.getAllByRole("img")).toHaveLength(3);
  });

  it("retourne à la liste sans proposer d'édition", async () => {
    const { onRetour } = afficher();

    expect(
      screen.queryByRole("button", { name: "Enregistrer les modifications" })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Retour aux projets" }));
    expect(onRetour).toHaveBeenCalledTimes(1);
  });
});

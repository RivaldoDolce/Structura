import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CATEGORIES_DEMO } from "@/fixtures/categories";
import { SECTIONS_DEMO } from "@/fixtures/sections";
import { FILTRES_CONTENUS_VIDES } from "@/schemas/contenu";

import { BarreFiltres } from "../barre-filtres";

import type { FiltresContenus } from "@/schemas/contenu";

const INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";

function afficher(filtres: FiltresContenus = FILTRES_CONTENUS_VIDES) {
  const onChangement = vi.fn<(filtres: FiltresContenus) => void>();
  render(
    <BarreFiltres
      filtres={filtres}
      sections={SECTIONS_DEMO}
      categories={CATEGORIES_DEMO.filter((categorie) => categorie.sectionId === INGENIERIE)}
      resultats={3}
      total={12}
      onChangement={onChangement}
    />
  );
  return { onChangement };
}

describe("BarreFiltres des contenus", () => {
  it("affiche le nombre de résultats sur le total", () => {
    afficher();
    expect(screen.getByText("3 sur 12")).toBeVisible();
  });

  it("désactive la catégorie tant qu'aucune section n'est choisie", async () => {
    const { onChangement } = afficher();
    const categorie = screen.getByLabelText("Catégorie");

    expect(categorie).toBeDisabled();

    await userEvent.selectOptions(screen.getByLabelText("Section"), INGENIERIE);

    expect(onChangement).toHaveBeenCalledWith({
      ...FILTRES_CONTENUS_VIDES,
      section: INGENIERIE,
      categorie: null,
    });
  });

  it("ne propose que les catégories de la section choisie", () => {
    afficher({ ...FILTRES_CONTENUS_VIDES, section: INGENIERIE });

    const categorie = screen.getByLabelText("Catégorie");
    expect(categorie).toBeEnabled();
    expect(screen.getByRole("option", { name: "Gros oeuvre" })).toBeVisible();
    expect(screen.queryByRole("option", { name: "Tables" })).not.toBeInTheDocument();
  });

  it("garde une option de repli pour une catégorie archivée", () => {
    afficher({
      ...FILTRES_CONTENUS_VIDES,
      section: INGENIERIE,
      categorie: "a1b2c3d4-9999-4aaa-8aaa-999999999999",
    });

    expect(screen.getByRole("option", { name: "Catégorie archivée" })).toBeVisible();
  });

  it("traduit les types en libellés lisibles", async () => {
    const { onChangement } = afficher();

    await userEvent.selectOptions(screen.getByLabelText("Type"), "FAQ");

    expect(onChangement).toHaveBeenCalledWith({ ...FILTRES_CONTENUS_VIDES, type: "FAQ" });
    expect(screen.getByRole("option", { name: "Questions fréquentes" })).toBeVisible();
  });

  it("réinitialise toute la sélection d'un geste", async () => {
    const { onChangement } = afficher({
      recherche: "table",
      section: INGENIERIE,
      categorie: null,
      type: "ARTICLE",
      statut: "PUBLIE",
    });

    await userEvent.click(screen.getByRole("button", { name: "Réinitialiser les filtres" }));

    expect(onChangement).toHaveBeenCalledWith(FILTRES_CONTENUS_VIDES);
  });

  it("n'offre pas de réinitialisation quand rien n'est filtré", () => {
    afficher();
    expect(
      screen.queryByRole("button", { name: "Réinitialiser les filtres" })
    ).not.toBeInTheDocument();
  });
});

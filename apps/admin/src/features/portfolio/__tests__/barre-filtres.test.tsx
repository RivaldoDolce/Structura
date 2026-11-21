import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CATEGORIES_DEMO } from "@/fixtures/categories";
import { SECTIONS_DEMO } from "@/fixtures/sections";
import { FILTRES_PROJETS_VIDES } from "@/schemas/portfolio";

import { BarreFiltresProjets } from "../barre-filtres";

import type { FiltresProjets } from "@/schemas/portfolio";

/**
 * La barre ne garde aucun état : elle lit les filtres de l'adresse et les rend
 * par `onChangement`. La catégorie en cascade est la règle la plus facile à
 * casser : elle n'existe pas sans section, et changer de section doit vider
 * l'ancienne sélection au lieu de la laisser pointer vers une catégorie
 * étrangère.
 */
const INGENIERIE = SECTIONS_DEMO[0]!;
const EBENISTERIE = SECTIONS_DEMO[1]!;
const CATEGORIES_INGENIERIE = CATEGORIES_DEMO.filter(
  (categorie) => categorie.sectionId === INGENIERIE.id
);

function afficher(filtres: FiltresProjets = FILTRES_PROJETS_VIDES, onChangement = vi.fn()) {
  render(
    <BarreFiltresProjets
      filtres={filtres}
      sections={SECTIONS_DEMO}
      categories={CATEGORIES_INGENIERIE}
      resultats={2}
      total={8}
      onChangement={onChangement}
    />
  );

  return { onChangement };
}

describe("BarreFiltresProjets", () => {
  it("désactive la catégorie tant qu'aucune section n'est choisie", () => {
    afficher();

    const categorie = screen.getByRole("combobox", { name: "Catégorie" });
    expect(categorie).toBeDisabled();
    expect(screen.getByRole("option", { name: "Choisissez une section" })).toBeVisible();
    expect(screen.getByText("2 sur 8")).toBeVisible();
  });

  it("rend la catégorie disponible avec la section et ses catégories", () => {
    afficher({ ...filtresVides(), section: INGENIERIE.id });

    expect(screen.getByRole("combobox", { name: "Catégorie" })).toBeEnabled();
    expect(screen.getByRole("option", { name: "Toutes les catégories" })).toBeVisible();
    for (const categorie of CATEGORIES_INGENIERIE) {
      expect(screen.getByRole("option", { name: categorie.nom })).toBeVisible();
    }
  });

  it("vide la catégorie quand la section change", async () => {
    const { onChangement } = afficher({
      ...filtresVides(),
      section: INGENIERIE.id,
      categorie: CATEGORIES_INGENIERIE[0]!.id,
    });

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Section" }),
      EBENISTERIE.id
    );

    expect(onChangement).toHaveBeenCalledWith({
      ...filtresVides(),
      section: EBENISTERIE.id,
      categorie: null,
    });
  });

  it("rend la recherche et le statut sans les interpréter", async () => {
    const { onChangement } = afficher();

    fireEvent.change(screen.getByRole("searchbox", { name: "Recherche" }), {
      target: { value: "villa" },
    });
    expect(onChangement).toHaveBeenLastCalledWith({
      ...filtresVides(),
      recherche: "villa",
    });

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Statut" }), "ARCHIVE");
    expect(onChangement).toHaveBeenLastCalledWith({
      ...filtresVides(),
      statut: "ARCHIVE",
    });
  });

  it("n'affiche le reset que sur une sélection active", async () => {
    const { onChangement } = afficher({ ...filtresVides(), recherche: "villa" });

    const reset = screen.getByRole("button", { name: "Réinitialiser les filtres" });
    await userEvent.click(reset);

    expect(onChangement).toHaveBeenCalledWith(filtresVides());
  });

  it("nomme une catégorie archivée hors de la liste courante", () => {
    afficher({
      ...filtresVides(),
      section: INGENIERIE.id,
      categorie: "a1b2c3d4-9999-4aaa-8aaa-999999999999",
    });

    expect(screen.getByRole("option", { name: "Catégorie archivée" })).toBeVisible();
  });
});

/** Filtres vides, avec une instance neuve : aucun test ne partage un objet. */
function filtresVides(): FiltresProjets {
  return { ...FILTRES_PROJETS_VIDES };
}

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CATEGORIES_DEMO } from "@/fixtures/categories";
import { CONTENUS_DEMO } from "@/fixtures/contenus";
import { MEDIAS_DEMO } from "@/fixtures/medias";
import { PROJETS_PORTFOLIO_DEMO } from "@/fixtures/projets-portfolio";
import { SECTIONS_DEMO } from "@/fixtures/sections";

import { capacitesPortfolio } from "../capacites";
import { FormulaireProjet } from "../formulaire-projet";
import { valeursDepuisProjet, valeursProjetVierges } from "../valeurs-formulaire-projet";

import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { ValeursFormulaireProjet } from "../valeurs-formulaire-projet";
import type { StatutPublication } from "@/schemas/base";

/**
 * Le formulaire tient trois promesses : le slug suit le titre tant qu'on ne
 * l'a pas corrigé, la catégorie appartient à sa section, et l'on ne peut pas
 * publier sans couverture. Les tests passent par les gestes réels — frappe,
 * sélection, clic — parce que c'est là que les règles se perdent.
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

const SECTION_IMMOBILIER = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03";
const SECTION_INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const SECTION_EBENISTERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02";
const CATEGORIE_INGENIERIE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";

function afficher(
  valeursInitiales: ValeursFormulaireProjet = valeursProjetVierges(),
  statutActuel: StatutPublication | null = null
) {
  const onEnregistrer = vi.fn(async (_valeurs: ValeursFormulaireProjet) => undefined);
  const onAnnuler = vi.fn();

  render(
    <FormulaireProjet
      mode={statutActuel === null ? "creation" : "edition"}
      valeursInitiales={valeursInitiales}
      references={REFERENCES}
      medias={MEDIAS_DEMO}
      contenus={CONTENUS_DEMO}
      capacites={capacitesPortfolio("ADMIN")}
      statutActuel={statutActuel}
      onEnregistrer={onEnregistrer}
      onAnnuler={onAnnuler}
    />
  );

  return { onEnregistrer, onAnnuler };
}

async function remplirBase() {
  await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "Villa Bastos");
  await userEvent.type(screen.getByRole("textbox", { name: "Résumé" }), "Un résumé de carte.");
  await userEvent.type(screen.getByRole("textbox", { name: "Localisation" }), "Yaoundé");
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Section" }), SECTION_IMMOBILIER);
}

describe("FormulaireProjet", () => {
  it("dérive le slug du titre tant qu'il n'a pas été corrigé", async () => {
    afficher();

    await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "Villa Bastos");
    expect(screen.getByRole("textbox", { name: /Adresse/ })).toHaveValue("villa-bastos");

    await userEvent.type(screen.getByRole("textbox", { name: /Adresse/ }), "-perso");
    await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), " bis");

    expect(screen.getByRole("textbox", { name: /Adresse/ })).toHaveValue("villa-bastos-perso");
  });

  it("vide la catégorie quand la section change", async () => {
    afficher();

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Section" }), SECTION_INGENIERIE);
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Catégorie" }), CATEGORIE_INGENIERIE);
    expect(screen.getByRole("combobox", { name: "Catégorie" })).toHaveValue(CATEGORIE_INGENIERIE);

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Section" }), SECTION_EBENISTERIE);

    expect(screen.getByRole("combobox", { name: "Catégorie" })).toHaveValue("");
  });

  it("refuse d'enregistrer une saisie incomplète, sans appeler le service", async () => {
    const { onEnregistrer } = afficher();

    await userEvent.click(screen.getByRole("button", { name: "Créer le projet" }));

    expect(screen.getAllByText(/Renseignez un titre/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Corrigez l'adresse/)).toBeVisible();
    expect(onEnregistrer).not.toHaveBeenCalled();
  });

  it("transmet les valeurs saisies, année et surface comprises", async () => {
    const { onEnregistrer } = afficher();
    await remplirBase();
    await userEvent.type(screen.getByRole("textbox", { name: "Année" }), "2025");
    await userEvent.type(screen.getByRole("textbox", { name: "Surface" }), "340 m²");

    await userEvent.click(screen.getByRole("button", { name: "Créer le projet" }));

    expect(onEnregistrer).toHaveBeenCalledTimes(1);
    const valeurs = onEnregistrer.mock.calls[0]![0];
    expect(valeurs.titre).toBe("Villa Bastos");
    expect(valeurs.slug).toBe("villa-bastos");
    expect(valeurs.annee).toBe("2025");
    expect(valeurs.surface).toBe("340 m²");
    expect(valeurs.sectionId).toBe(SECTION_IMMOBILIER);
  });

  it("refuse une année qui n'est pas un entier", async () => {
    afficher();
    await remplirBase();
    await userEvent.type(screen.getByRole("textbox", { name: "Année" }), "20a");

    await userEvent.click(screen.getByRole("button", { name: "Créer le projet" }));

    expect(screen.getByText("L'année doit être un nombre entier.")).toBeVisible();
  });

  it("dit que la couverture manque pour publier, puis se tait quand elle est choisie", async () => {
    afficher();
    await remplirBase();

    expect(screen.getByText(/Choisissez une couverture/)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Choisir une image" }));
    await userEvent.click(screen.getByRole("button", { name: /Choisir « villa-patio-padouk-facade/ }));

    expect(screen.queryByText(/Choisissez une couverture/)).not.toBeInTheDocument();
    expect(
      screen.getByText(/Tous les champs requis sont réunis/)
    ).toBeVisible();
  });

  it("n'offre jamais la couverture choisie dans la galerie", async () => {
    afficher();
    await userEvent.click(screen.getByRole("button", { name: "Choisir une image" }));
    await userEvent.click(screen.getByRole("button", { name: /Choisir « villa-patio-padouk-facade/ }));

    await userEvent.click(screen.getByRole("button", { name: "Ajouter une image" }));

    expect(
      screen.queryByRole("button", { name: /Choisir « villa-patio-padouk-facade/ })
    ).not.toBeInTheDocument();
  });

  it("confirme avant d'abandonner une saisie modifiée", async () => {
    const { onAnnuler } = afficher();

    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(onAnnuler).toHaveBeenCalledTimes(1);

    await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "Villa");
    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.getByText("Abandonner les modifications ?")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Abandonner" }));
    expect(onAnnuler).toHaveBeenCalledTimes(2);
  });

  it("dit qu'un projet publié reste publié après enregistrement", () => {
    const projet = PROJETS_PORTFOLIO_DEMO[0]!;
    afficher(valeursDepuisProjet(projet), projet.statut);

    expect(
      screen.getByText(/Ce projet est publié. Enregistrer met à jour la fiche publiée/)
    ).toBeVisible();
    expect(screen.getByText("Enregistrer met à jour la fiche publiée.")).toBeVisible();
    expect(screen.getByText("Publié")).toBeVisible();
  });

  it("préremplit la couverture et la galerie d'un projet existant", () => {
    const projet = PROJETS_PORTFOLIO_DEMO[3]!;
    afficher(valeursDepuisProjet(projet), projet.statut);

    expect(screen.getByText("table-reunion-salle-bois.webp")).toBeVisible();
    expect(screen.getByText("console-iroko.webp")).toBeVisible();
    expect(screen.getByText("macro-padouk.webp")).toBeVisible();
  });
});

import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  apercuDepuisValeurs,
  versSaisieCreation,
  versSaisieModification,
} from "../valeurs-formulaire-section";
import { FormulaireSection } from "../formulaire-section";

/**
 * Formulaire de section — logique pure d'abord, rendu ensuite.
 *
 * Le formulaire est le seul endroit où une saisie devient une phrase du
 * dépôt : les conversions vivent donc dans un module pur, testé sans DOM,
 * et le rendu ne fait qu'afficher ce que la logique a décidé.
 */
describe("valeurs-formulaire-section — conversions pures", () => {
  it("convertit des valeurs remplies en saisie de création, code compris", () => {
    expect(
      versSaisieCreation({
        nom: "  Ébénisterie d'art  ",
        slug: "ebenisterie-art",
        resume: "Mobilier sur mesure.",
        description: "",
        ordre: "3",
        afficherDansNavigation: true,
      })
    ).toEqual({
      nom: "Ébénisterie d'art",
      code: "EBENISTERIE_D_ART",
      slug: "ebenisterie-art",
      resume: "Mobilier sur mesure.",
      description: null,
      ordre: 3,
      afficherDansNavigation: true,
    });
  });

  it("rend un résumé vide comme une absence, pas comme une faute à venir", () => {
    const saisie = versSaisieCreation({
      nom: "Immobilier",
      slug: "immobilier",
      resume: "   ",
      description: "   ",
      ordre: "0",
      afficherDansNavigation: false,
    });
    expect(saisie.resume).toBeNull();
    expect(saisie.description).toBeNull();
  });

  it("convertit des valeurs remplies en saisie de modification, sans code", () => {
    expect(
      versSaisieModification({
        nom: "Ingénierie",
        slug: "ingenierie",
        resume: "",
        description: "Texte long.",
        ordre: "1",
        afficherDansNavigation: true,
      })
    ).toEqual({
      nom: "Ingénierie",
      slug: "ingenierie",
      resume: null,
      description: "Texte long.",
      ordre: 1,
      afficherDansNavigation: true,
    });
  });

  it("dérive un aperçu vivant depuis la saisie en cours", () => {
    expect(
      apercuDepuisValeurs({
        nom: "Ébénisterie",
        slug: "ebenisterie",
        resume: "Mobilier sur mesure.",
        description: "",
        ordre: "2",
        afficherDansNavigation: false,
      })
    ).toEqual({
      nom: "Ébénisterie",
      slug: "ebenisterie",
      resume: "Mobilier sur mesure.",
      route: "/ebenisterie",
      dansNavigation: false,
    });
  });

  it("l'aperçu nomme une section sans nom plutôt que d'afficher du vide", () => {
    expect(
      apercuDepuisValeurs({
        nom: "   ",
        slug: "",
        resume: "",
        description: "",
        ordre: "0",
        afficherDansNavigation: true,
      }).nom
    ).toBe("Sans nom");
  });
});

describe("FormulaireSection — rendu premium en deux colonnes", () => {
  function afficher(proprietes?: Partial<Parameters<typeof FormulaireSection>[0]>) {
    const soumettre = vi.fn();
    render(
      <FormulaireSection
        valeursInitiales={{
          nom: "",
          slug: "",
          resume: "",
          description: "",
          ordre: "0",
          afficherDansNavigation: true,
        }}
        {...proprietes}
        onSoumettre={soumettre}
      />
    );
    return soumettre;
  }

  it("affiche l'identité à gauche et l'aperçu public à droite", () => {
    afficher();
    expect(screen.getByRole("textbox", { name: /nom/i })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /adresse/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Apercu public" })).toBeInTheDocument();
  });

  it("affiche le code généré en création, jamais éditable", () => {
    afficher();
    expect(screen.getByText(/identifiant technique/i)).toBeInTheDocument();
  });

  it("affiche le code figé en édition, lisible mais pas modifiable", () => {
    afficher({ mode: "edition", codeFige: "INGENIERIE" });
    expect(screen.getByText("INGENIERIE")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: /code/i })).not.toBeInTheDocument();
  });

  it("propose l'adresse depuis le nom tant qu'elle n'a pas été touchée", async () => {
    const utilisateur = userEvent.setup();
    afficher();
    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), "Menuiserie intérieure");
    expect(screen.getByRole("textbox", { name: /adresse/i })).toHaveValue("menuiserie-interieure");
  });

  it("ne réécrit jamais une adresse que l'opérateur a corrigée", async () => {
    const utilisateur = userEvent.setup();
    afficher();
    const adresse = screen.getByRole("textbox", { name: /adresse/i });
    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), "Menuiserie");
    await utilisateur.clear(adresse);
    await utilisateur.type(adresse, "menuiserie-sur-mesure");
    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), " intérieure");
    expect(adresse).toHaveValue("menuiserie-sur-mesure");
  });

  it("signale chaque champ fautif sous son libellé, avant tout envoi", async () => {
    const utilisateur = userEvent.setup();
    const soumettre = afficher();
    await utilisateur.click(screen.getByRole("button", { name: "Creer la section" }));
    expect(await screen.findByText(/renseignez un nom/i)).toBeInTheDocument();
    expect(soumettre).not.toHaveBeenCalled();
  });

  it("fait vivre l'aperçu pendant la frappe", async () => {
    const utilisateur = userEvent.setup();
    afficher();
    await utilisateur.type(screen.getByRole("textbox", { name: /nom/i }), "Immobilier");
    expect(await screen.findByText("/immobilier")).toBeInTheDocument();
  });
});

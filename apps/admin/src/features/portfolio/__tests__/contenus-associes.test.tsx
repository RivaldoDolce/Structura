import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CATEGORIES_DEMO } from "@/fixtures/categories";
import { CONTENUS_DEMO } from "@/fixtures/contenus";
import { SECTIONS_DEMO } from "@/fixtures/sections";

import { ContenusAssocies } from "../contenus-associes";

import type { ReferencesEditoriales } from "@/features/references-editoriales";

/**
 * Les contenus associés racontent un rapport éditorial, dans l'ordre choisi.
 * Le composant ne propose jamais un contenu archivé — le service le refuse —
 * mais il montre ceux qui l'étaient déjà, avec un avertissement, pour qu'on
 * puisse les retirer au lieu de découvrir le refus à l'enregistrement.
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

const PUBLIES = CONTENUS_DEMO.filter((contenu) => contenu.statut !== "ARCHIVE");
const ARCHIVE = CONTENUS_DEMO.find((contenu) => contenu.statut === "ARCHIVE")!;

function afficher(
  valeurs: string[] = [],
  peutChoisir = true,
  onChange = vi.fn<(valeurs: string[]) => void>()
) {
  render(
    <ContenusAssocies
      contenus={CONTENUS_DEMO}
      references={REFERENCES}
      valeurs={valeurs}
      onChange={onChange}
      peutChoisir={peutChoisir}
    />
  );

  return { onChange };
}

describe("ContenusAssocies", () => {
  it("dit l'absence d'association et propose les contenus disponibles", () => {
    afficher();

    expect(screen.getByText("Aucun contenu associé")).toBeVisible();
    expect(screen.getByText("0 sur 8 contenus associés")).toBeVisible();
    expect(screen.getByText(PUBLIES[0]!.titre)).toBeVisible();
  });

  it("ne propose jamais un contenu archivé", () => {
    afficher();

    expect(screen.queryByText(ARCHIVE.titre)).not.toBeInTheDocument();
  });

  it("recherche par titre, type ou rattachement", async () => {
    afficher();

    await userEvent.type(screen.getByLabelText("Rechercher un contenu"), "ferraillage");

    expect(
      screen.getByText("Pourquoi un plan de ferraillage précède le coulage")
    ).toBeVisible();
    expect(screen.queryByText("Le béton armé, expliqué simplement")).not.toBeInTheDocument();
  });

  it("ajoute un contenu dans l'ordre de sélection", async () => {
    const { onChange } = afficher();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Associer « Ingénierie & construction : notre méthode »",
      })
    );

    expect(onChange).toHaveBeenCalledWith([PUBLIES[0]!.id]);
  });

  it("monte, descend et retire un contenu associé", async () => {
    const { onChange } = afficher([PUBLIES[0]!.id, PUBLIES[1]!.id]);

    expect(screen.getByText(PUBLIES[0]!.titre)).toBeVisible();
    expect(screen.getByText(PUBLIES[1]!.titre)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Descendre le contenu 1" }));
    expect(onChange).toHaveBeenLastCalledWith([PUBLIES[1]!.id, PUBLIES[0]!.id]);

    await userEvent.click(screen.getByRole("button", { name: "Retirer le contenu 2" }));
    expect(onChange).toHaveBeenLastCalledWith([PUBLIES[0]!.id]);
  });

  it("signale un contenu déjà associé devenu archivé", async () => {
    const { onChange } = afficher([ARCHIVE.id]);

    expect(screen.getByText("Archivé")).toBeVisible();
    expect(screen.getByText(/Retirez-le avant d'enregistrer/)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Retirer le contenu 1" }));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it("borne l'association à huit contenus", () => {
    afficher(PUBLIES.slice(0, 8).map((contenu) => contenu.id));

    const boutons = screen.getAllByRole("button", { name: /^Associer/ });
    expect(boutons.length).toBeGreaterThan(0);
    for (const bouton of boutons) {
      expect(bouton).toBeDisabled();
      expect(bouton).toHaveAttribute("title", "Maximum 8 contenus associés.");
    }
  });

  it("explique le refus de lecture des contenus", () => {
    afficher([], false);

    expect(screen.getByText(/La permission de lecture des contenus est requise/)).toBeVisible();
    expect(screen.queryByLabelText("Rechercher un contenu")).not.toBeInTheDocument();
  });
});

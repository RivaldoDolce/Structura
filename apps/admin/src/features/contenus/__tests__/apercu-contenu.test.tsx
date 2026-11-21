import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";

import { valeursVierges } from "../valeurs-formulaire-contenu";
import { ApercuContenu } from "../apercu-contenu";

import type { ValeursFormulaireContenu } from "../valeurs-formulaire-contenu";

const SECTION = { nom: "Ingénierie & construction" };
const CATEGORIE = { nom: "Gros oeuvre" };

function valeurs(partiel: Partial<ValeursFormulaireContenu> = {}): ValeursFormulaireContenu {
  return {
    ...valeursVierges(),
    type: "ARTICLE",
    titre: "Pourquoi un plan de ferraillage",
    slug: "plan-de-ferraillage",
    extrait: "Le ferraillage se lit sur un plan.",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    ...partiel,
  };
}

/**
 * L'aperçu ne doit rien inventer : ni image d'emprunt, ni titre de
 * remplacement présenté comme réel. Il montre la carte éditoriale telle
 * qu'elle se remplit, et dit que le site public n'est pas encore branché.
 */
describe("ApercuContenu", () => {
  it("affiche les libellés de repli quand rien n'est saisi", () => {
    render(<ApercuContenu valeurs={valeursVierges()} couverture={null} />);

    expect(screen.getByText("Type à choisir")).toBeVisible();
    expect(screen.getByText("Titre du contenu")).toBeVisible();
    expect(screen.getByText("Section à choisir")).toBeVisible();
    expect(screen.getByText(/Titre SEO non renseigné/)).toBeVisible();
  });

  it("rend le type, le rattachement et le titre saisis", () => {
    render(<ApercuContenu valeurs={valeurs()} section={SECTION} categorie={CATEGORIE} couverture={null} />);

    expect(screen.getByText("Article")).toBeVisible();
    expect(screen.getByText(/Ingénierie & construction/)).toBeVisible();
    expect(screen.getByText(/Gros oeuvre/)).toBeVisible();
    expect(screen.getByText("Pourquoi un plan de ferraillage")).toBeVisible();
    expect(screen.getByText("Le ferraillage se lit sur un plan.")).toBeVisible();
  });

  it("montre la couverture réelle, avec son alternative", () => {
    const couverture = MEDIAS_DEMO.find(
      (media) => media.id === "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01"
    )!;

    render(<ApercuContenu valeurs={valeurs()} section={SECTION} couverture={couverture} />);

    expect(
      screen.getByRole("img", { name: /Table de réunion monobloc en bois massif/ })
    ).toBeVisible();
  });

  it("dit que le site public n'est pas branché", () => {
    render(<ApercuContenu valeurs={valeurs()} couverture={null} />);

    expect(screen.getByText(/Le site public n'est pas branché/)).toBeVisible();
  });
});

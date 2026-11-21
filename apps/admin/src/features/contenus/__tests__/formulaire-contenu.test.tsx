import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CATEGORIES_DEMO } from "@/fixtures/categories";
import { MEDIAS_DEMO } from "@/fixtures/medias";
import { SECTIONS_DEMO } from "@/fixtures/sections";
import { ErreurRepository } from "@/repositories/erreur-repository";

import { FormulaireContenu } from "../formulaire-contenu";
import { valeursVierges } from "../valeurs-formulaire-contenu";

import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { ValeursFormulaireContenu } from "../valeurs-formulaire-contenu";

const INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const EBENISTERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02";
const GROS_OEUVRE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";

function references(): ReferencesEditoriales {
  return {
    sections: [...SECTIONS_DEMO],
    categoriesParSection: new Map(
      SECTIONS_DEMO.map((section) => [
        section.id,
        CATEGORIES_DEMO.filter((categorie) => categorie.sectionId === section.id),
      ])
    ),
    categoriesParId: new Map(CATEGORIES_DEMO.map((categorie) => [categorie.id, categorie])),
    sectionsParId: new Map(SECTIONS_DEMO.map((section) => [section.id, section])),
  };
}

interface Options {
  mode?: "creation" | "edition";
  valeurs?: ValeursFormulaireContenu;
  peutChoisirCouverture?: boolean;
  onEnregistrer?: (valeurs: ValeursFormulaireContenu) => Promise<void>;
}

function afficher(options: Options = {}) {
  const onEnregistrer = options.onEnregistrer ?? vi.fn(async () => undefined);
  const onAnnuler = vi.fn();

  render(
    <FormulaireContenu
      mode={options.mode ?? "creation"}
      valeursInitiales={options.valeurs ?? valeursVierges()}
      references={references()}
      medias={MEDIAS_DEMO}
      peutChoisirCouverture={options.peutChoisirCouverture ?? true}
      onEnregistrer={onEnregistrer}
      onAnnuler={onAnnuler}
    />
  );

  return { onEnregistrer, onAnnuler };
}

function valeursValides(partiel: Partial<ValeursFormulaireContenu> = {}): ValeursFormulaireContenu {
  return {
    ...valeursVierges(),
    type: "ARTICLE",
    titre: "Plan de ferraillage",
    slug: "plan-de-ferraillage",
    sectionId: INGENIERIE,
    ...partiel,
  };
}

/**
 * Le formulaire est le seul endroit où une frappe devient une phrase du
 * service. Ces tests couvrent les règles qui ne se voient qu'à l'usage : le
 * slug suit le titre tant qu'on ne le touche pas, la catégorie appartient à sa
 * section, le type ne se change plus, et un refus du service ne doit jamais
 * emporter la saisie.
 */
describe("FormulaireContenu", () => {
  it("exige le type avant tout envoi et le dit sur le champ", async () => {
    const { onEnregistrer } = afficher();

    await userEvent.click(screen.getByRole("button", { name: "Créer le contenu" }));

    expect(screen.getByText(/Choisissez le type du contenu/)).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Type de contenu" })).toHaveAttribute("aria-invalid", "true");
    expect(onEnregistrer).not.toHaveBeenCalled();
  });

  it("fait suivre le slug au titre tant qu'il n'est pas touché", async () => {
    afficher();

    await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "Plan de ferraillage");
    expect(screen.getByRole("textbox", { name: "Adresse" })).toHaveValue("plan-de-ferraillage");

    await userEvent.clear(screen.getByRole("textbox", { name: "Adresse" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Adresse" }), "mon-adresse");
    await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), " complémentaire");

    expect(screen.getByRole("textbox", { name: "Adresse" })).toHaveValue("mon-adresse");
  });

  it("réinitialise la catégorie quand la section change", async () => {
    afficher();

    const categorie = screen.getByRole("combobox", { name: "Catégorie" });
    expect(categorie).toBeDisabled();

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Section" }), INGENIERIE);
    expect(screen.getByRole("combobox", { name: "Catégorie" })).toBeEnabled();

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Catégorie" }), GROS_OEUVRE);
    expect(screen.getByRole("combobox", { name: "Catégorie" })).toHaveValue(GROS_OEUVRE);

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Section" }), EBENISTERIE);

    expect(screen.getByRole("combobox", { name: "Catégorie" })).toHaveValue("");
    expect(screen.getByRole("option", { name: "Tables" })).toBeVisible();
    expect(screen.queryByRole("option", { name: "Gros oeuvre" })).not.toBeInTheDocument();
  });

  it("envoie une saisie de création complète, normalisée", async () => {
    const { onEnregistrer } = afficher();

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Type de contenu" }), "ARTICLE");
    await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "  Plan de ferraillage  ");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Section" }), INGENIERIE);
    await userEvent.type(screen.getByRole("textbox", { name: "Extrait" }), "  Un extrait utile.  ");

    await userEvent.click(screen.getByRole("button", { name: "Créer le contenu" }));

    await waitFor(() => expect(onEnregistrer).toHaveBeenCalledTimes(1));
    expect(onEnregistrer).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "ARTICLE",
        titre: "  Plan de ferraillage  ",
        slug: "plan-de-ferraillage",
        sectionId: INGENIERIE,
        categorieId: "",
        extrait: "  Un extrait utile.  ",
      })
    );
  });

  it("affiche les erreurs du domaine sans appeler le service", async () => {
    const { onEnregistrer } = afficher({
      valeurs: valeursValides({ titre: "", slug: "Pas Une Adresse", sectionId: "" }),
    });

    await userEvent.click(screen.getByRole("button", { name: "Créer le contenu" }));

    expect(screen.getByText(/Renseignez un titre/)).toBeVisible();
    expect(screen.getByText(/Corrigez l'adresse/)).toBeVisible();
    expect(screen.getByText(/Rattachez le contenu à une section/)).toBeVisible();
    expect(onEnregistrer).not.toHaveBeenCalled();
  });

  it("fige le type en édition et le dit", () => {
    afficher({ mode: "edition", valeurs: valeursValides() });

    expect(screen.getByRole("combobox", { name: "Type de contenu" })).toBeDisabled();
    expect(screen.getByText(/Le type ne se change plus après création/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Enregistrer les modifications" })).toBeVisible();
  });

  it("confirme la sortie quand des modifications sont en attente", async () => {
    const { onAnnuler } = afficher();

    await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "Brouillon en cours");
    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));

    const dialogue = screen.getByRole("dialog");
    expect(within(dialogue).getByText("Abandonner les modifications ?")).toBeVisible();
    expect(onAnnuler).not.toHaveBeenCalled();

    await userEvent.click(within(dialogue).getByRole("button", { name: "Abandonner" }));

    expect(onAnnuler).toHaveBeenCalledTimes(1);
  });

  it("sort sans confirmation quand rien n'a changé", async () => {
    const { onAnnuler } = afficher();

    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onAnnuler).toHaveBeenCalledTimes(1);
  });

  it("garde la saisie quand le service refuse", async () => {
    const onEnregistrer = vi.fn(async () => {
      throw new ErreurRepository("CONFLICT", "Cette adresse est déjà utilisée par un autre contenu.");
    });
    afficher({ valeurs: valeursValides(), onEnregistrer });

    await userEvent.click(screen.getByRole("button", { name: "Créer le contenu" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cette adresse est déjà utilisée par un autre contenu."
    );
    expect(screen.getByRole("textbox", { name: "Titre" })).toHaveValue("Plan de ferraillage");
    expect(screen.getByRole("button", { name: "Créer le contenu" })).toBeEnabled();
  });

  it("choisit une couverture dans la médiathèque et la montre", async () => {
    afficher();

    await userEvent.click(screen.getByRole("button", { name: "Choisir une image" }));
    await userEvent.click(
      screen.getByRole("button", { name: /Choisir « table-reunion-salle-bois/ })
    );

    expect(screen.getByRole("button", { name: "Retirer la couverture" })).toBeVisible();
    expect(screen.getAllByRole("img", { name: /Table de réunion/ })).toHaveLength(2);
  });

  it("explique l'absence de permission média au lieu d'un bouton mort", () => {
    afficher({ peutChoisirCouverture: false });

    expect(screen.queryByRole("button", { name: "Choisir une image" })).not.toBeInTheDocument();
    expect(screen.getByText(/permission de lecture/)).toBeVisible();
  });

  it("met à jour l'aperçu pendant la frappe", async () => {
    afficher();

    await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "Plan de ferraillage");
    await userEvent.type(screen.getByRole("textbox", { name: "Titre SEO" }), "Le plan de ferraillage");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Section" }), INGENIERIE);

    const apercu = screen.getByRole("region", { name: "Aperçu" });
    expect(within(apercu).getByText("Plan de ferraillage")).toBeVisible();
    expect(within(apercu).getByText("Le plan de ferraillage")).toBeVisible();
    expect(within(apercu).getByText(/Ingénierie & construction/)).toBeVisible();
  });
});

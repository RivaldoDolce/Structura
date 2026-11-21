import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";
import { PLANS_DEMO } from "@/fixtures/plans";

import { capacitesPlans } from "../capacites";
import { FormulairePlan } from "../formulaire-plan";
import { valeursDepuisPlan, valeursPlanVierges } from "../valeurs-formulaire-plan";

import type { ValeursFormulairePlan } from "../valeurs-formulaire-plan";
import type { StatutPublication } from "@/schemas/base";

/**
 * Le formulaire tient quatre promesses : la référence suit le titre tant qu'on
 * ne l'a pas corrigée, les nombres restent des chaînes jusqu'à la soumission,
 * le fichier complet est un PDF, et l'on ne peut pas publier sans couverture.
 * Les tests passent par les gestes réels — frappe, sélection, clic.
 */
function afficher(
  valeursInitiales: ValeursFormulairePlan = valeursPlanVierges(),
  statutActuel: StatutPublication | null = null
) {
  const onEnregistrer = vi.fn(async (_valeurs: ValeursFormulairePlan) => undefined);
  const onAnnuler = vi.fn();

  render(
    <FormulairePlan
      mode={statutActuel === null ? "creation" : "edition"}
      valeursInitiales={valeursInitiales}
      medias={MEDIAS_DEMO}
      capacites={capacitesPlans("ADMIN")}
      statutActuel={statutActuel}
      onEnregistrer={onEnregistrer}
      onAnnuler={onAnnuler}
    />
  );

  return { onEnregistrer, onAnnuler };
}

async function remplirBase() {
  await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "Villa R+1 patio padouk");
  await userEvent.selectOptions(
    screen.getByRole("combobox", { name: "Type de bâtiment" }),
    "villa"
  );
  await userEvent.type(screen.getByRole("textbox", { name: "Prix (FCFA)" }), "4500000");
  await userEvent.type(screen.getByRole("textbox", { name: "Description" }), "Villa contemporaine.");
}

describe("FormulairePlan", () => {
  it("dérive la référence du titre tant qu'elle n'est pas corrigée", async () => {
    afficher();

    await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), "Villa Bastos");
    expect(screen.getByRole("textbox", { name: "Référence" })).toHaveValue("VILLA-BASTOS");

    await userEvent.type(screen.getByRole("textbox", { name: "Référence" }), "-PAD");
    await userEvent.type(screen.getByRole("textbox", { name: "Titre" }), " bis");

    expect(screen.getByRole("textbox", { name: "Référence" })).toHaveValue("VILLA-BASTOS-PAD");
  });

  it("fige la référence en édition", () => {
    const plan = PLANS_DEMO[0]!;
    afficher(valeursDepuisPlan(plan), plan.statut);

    expect(screen.getByRole("textbox", { name: "Référence" })).toBeDisabled();
    expect(screen.getByText(/La référence est figée/)).toBeVisible();
  });

  it("refuse d'enregistrer une saisie incomplète, sans appeler le service", async () => {
    const { onEnregistrer } = afficher();

    await userEvent.click(screen.getByRole("button", { name: "Créer le plan" }));

    expect(screen.getAllByText(/Renseignez un titre/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Référence invalide/)).toBeVisible();
    expect(screen.getByText(/Renseignez un prix/)).toBeVisible();
    expect(onEnregistrer).not.toHaveBeenCalled();
  });

  it("transmet les valeurs saisies, caractéristiques une par ligne", async () => {
    const { onEnregistrer } = afficher();
    await remplirBase();
    await userEvent.type(
      screen.getByRole("textbox", { name: "Caractéristiques" }),
      "Patio ventilé{enter}Menuiseries padouk"
    );

    await userEvent.click(screen.getByRole("button", { name: "Créer le plan" }));

    expect(onEnregistrer).toHaveBeenCalledTimes(1);
    const valeurs = onEnregistrer.mock.calls[0]![0];
    expect(valeurs.reference).toBe("VILLA-R-1-PATIO-PADOUK");
    expect(valeurs.titre).toBe("Villa R+1 patio padouk");
    expect(valeurs.typeBatiment).toBe("villa");
    expect(valeurs.prixFcfa).toBe("4500000");
    expect(valeurs.caracteristiques).toBe("Patio ventilé\nMenuiseries padouk");
  });

  it("refuse un prix qui n'est pas un entier", async () => {
    afficher();
    await remplirBase();
    await userEvent.clear(screen.getByRole("textbox", { name: "Prix (FCFA)" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Prix (FCFA)" }), "4 500 000");

    await userEvent.click(screen.getByRole("button", { name: "Créer le plan" }));

    // La faute se dit au champ (correction) et dans l'aperçu (readiness de
    // publication) : deux décisions distinctes, même convention que le
    // formulaire de projet.
    expect(screen.getAllByText(/Renseignez un prix en FCFA/).length).toBeGreaterThan(0);
  });

  it("dit que la couverture manque pour publier, puis se tait quand elle est choisie", async () => {
    afficher();
    await remplirBase();

    expect(screen.getByText(/Choisissez une couverture/)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Choisir une image" }));
    await userEvent.click(
      screen.getByRole("button", { name: /Choisir « villa-patio-padouk-facade/ })
    );

    expect(screen.queryByText(/Choisissez une couverture/)).not.toBeInTheDocument();
    expect(screen.getByText(/Tous les champs requis sont réunis/)).toBeVisible();
  });

  it("choisit le fichier complet parmi les PDF prêts", async () => {
    afficher();

    await userEvent.click(screen.getByRole("button", { name: "Choisir un PDF" }));
    await userEvent.click(
      screen.getByRole("button", { name: /Choisir « plan-structure-r2/ })
    );

    expect(screen.getByText("plan-structure-r2.pdf")).toBeVisible();
  });

  it("n'offre jamais la couverture choisie dans la galerie", async () => {
    afficher();
    await userEvent.click(screen.getByRole("button", { name: "Choisir une image" }));
    await userEvent.click(
      screen.getByRole("button", { name: /Choisir « villa-patio-padouk-facade/ })
    );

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

  it("dit qu'un plan publié reste publié après enregistrement", () => {
    const plan = PLANS_DEMO[0]!;
    afficher(valeursDepuisPlan(plan), plan.statut);

    expect(screen.getByText(/Ce plan est publié. Enregistrer met à jour la fiche publiée/)).toBeVisible();
    expect(screen.getByText("Enregistrer met à jour la fiche publiée.")).toBeVisible();
  });
});

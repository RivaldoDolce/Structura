import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";
import { PLANS_DEMO } from "@/fixtures/plans";

import { FichePlanArchivee } from "../fiche-plan-archivee";

/**
 * Un archivage doux ne rend pas le travail illisible : le plan reste
 * consultable avec son prix, ses mesures, son fichier et ses images. Ce qui
 * disparaît, c'est le geste — aucun formulaire, aucune publication, aucune
 * promesse de restauration.
 */
describe("FichePlanArchivee", () => {
  const plan = PLANS_DEMO[6]!;

  function afficher() {
    const onRetour = vi.fn();
    render(<FichePlanArchivee plan={plan} medias={MEDIAS_DEMO} onRetour={onRetour} />);
    return { onRetour };
  }

  it("identifie le plan et son archivage", () => {
    afficher();

    expect(screen.getByText(/Plan archivé le/)).toBeVisible();
    expect(screen.getByText("Duplex Akon")).toBeVisible();
    expect(screen.getByText("ST-DUPLEX-AKON")).toBeVisible();
    expect(screen.getByText(/3[\s  ]200[\s  ]000 FCFA/)).toBeVisible();
  });

  it("conserve le récit, les caractéristiques et les mesures", () => {
    afficher();

    expect(screen.getByText(plan.description!)).toBeVisible();
    for (const caracteristique of plan.caracteristiques) {
      expect(screen.getByText(caracteristique)).toBeVisible();
    }
    expect(screen.getByText("180 m²")).toBeVisible();
    expect(screen.getByText("2 niveaux")).toBeVisible();
    expect(screen.getByText("3 chambres")).toBeVisible();
    expect(screen.getByText("2 salles de bain")).toBeVisible();
  });

  it("montre la couverture, la galerie et le fichier complet", () => {
    afficher();

    expect(screen.getByAltText(/Façade de deux duplex jumelés/)).toBeVisible();
    expect(screen.getByAltText(/Dalle de béton frais/)).toBeVisible();
    expect(screen.getByText("plan-structure-r2.pdf")).toBeVisible();
  });

  it("reste en lecture seule et propose le retour", async () => {
    const { onRetour } = afficher();

    expect(
      screen.queryByRole("button", { name: "Enregistrer les modifications" })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publier" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Retour aux plans" }));
    expect(onRetour).toHaveBeenCalled();
  });
});

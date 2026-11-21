import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";

import { ChoixDocument } from "../choix-document";

/**
 * Le fichier complet d'un plan est un PDF, jamais une image.
 *
 * Le composant ne propose donc que les documents prêts de la médiathèque, et
 * nomme le fichier choisi : l'opérateur doit savoir exactement quel livrable
 * partira après paiement.
 */
function afficher(
  valeur = "",
  options: { peutChoisir?: boolean; medias?: typeof MEDIAS_DEMO } = {}
) {
  const onChange = vi.fn<(mediaId: string) => void>();

  render(
    <ChoixDocument
      medias={options.medias ?? MEDIAS_DEMO}
      valeur={valeur}
      onChange={onChange}
      peutChoisir={options.peutChoisir ?? true}
    />
  );

  return { onChange };
}

describe("ChoixDocument", () => {
  it("nomme l'absence de fichier comme un état légitime", () => {
    afficher();

    expect(screen.getByText("Aucun fichier complet")).toBeVisible();
    expect(screen.getByText(/Le PDF livré après paiement reste facultatif/)).toBeVisible();
  });

  it("montre le document choisi avec son nom, son titre et son poids", () => {
    afficher("c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d");

    expect(screen.getByText("plan-structure-r2.pdf")).toBeVisible();
    expect(screen.getByText("Plan de structure — révision 2")).toBeVisible();
    expect(screen.getByText("PDF · 1,2 Mo")).toBeVisible();
  });

  it("ne propose que les PDF prêts dans le sélecteur", async () => {
    afficher();

    await userEvent.click(screen.getByRole("button", { name: "Choisir un PDF" }));

    expect(screen.getByText("Choisir le fichier complet")).toBeVisible();
    expect(
      screen.getByRole("button", { name: /Choisir « plan-structure-r2/ })
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /ancien-plan-masse/ })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /villa-patio-padouk-facade/ })
    ).not.toBeInTheDocument();
  });

  it("rend le choix et permet de retirer le document", async () => {
    const { onChange } = afficher();

    await userEvent.click(screen.getByRole("button", { name: "Choisir un PDF" }));
    await userEvent.click(screen.getByRole("button", { name: /Choisir « plan-structure-r2/ }));
    expect(onChange).toHaveBeenCalledWith("c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d");

    const { onChange: onChangeRetrait } = afficher("c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d");
    await userEvent.click(screen.getByRole("button", { name: "Retirer le fichier complet" }));
    expect(onChangeRetrait).toHaveBeenCalledWith("");
  });

  it("explique une permission de lecture manquante plutôt que d'ouvrir un sélecteur vide", () => {
    afficher("", { peutChoisir: false });

    expect(screen.getByText(/La médiathèque exige la permission de lecture/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Choisir un PDF" })).not.toBeInTheDocument();
  });
});

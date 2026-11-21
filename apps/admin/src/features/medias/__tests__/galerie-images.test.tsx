import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";

import { GalerieImages } from "../galerie-images";

/**
 * La galerie générique est partagée par le portfolio et le catalogue : une
 * seule façon d'ajouter, d'ordonner et de retirer une image, avec la limite
 * propre à chaque domaine.
 */
const IMAGE_1 = MEDIAS_DEMO[0]!.id;
const IMAGE_2 = MEDIAS_DEMO[1]!.id;
const COUVERTURE = MEDIAS_DEMO[6]!.id;

function afficher(valeurs: string[] = [], limite = 3) {
  const onChange = vi.fn<(valeurs: string[]) => void>();

  render(
    <GalerieImages
      medias={MEDIAS_DEMO}
      couvertureId={COUVERTURE}
      valeurs={valeurs}
      onChange={onChange}
      peutChoisir
      limite={limite}
      descriptionVide="La galerie montre le plan sous d'autres angles."
    />
  );

  return { onChange };
}

describe("GalerieImages", () => {
  it("reprend la description du domaine et le compte de la limite", () => {
    afficher([IMAGE_1], 12);

    expect(screen.getByText("La galerie montre le plan sous d'autres angles.")).toBeVisible();
    expect(screen.getByText("1 sur 12 images")).toBeVisible();
  });

  it("ajoute une image et écarte la couverture", async () => {
    const { onChange } = afficher();

    await userEvent.click(screen.getByRole("button", { name: "Ajouter une image" }));
    expect(
      screen.queryByRole("button", { name: /Choisir « villa-patio-padouk-facade/ })
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Choisir « table-reunion-salle-bois/ }));
    expect(onChange).toHaveBeenCalledWith([IMAGE_1]);
  });

  it("désactive l'ajout à la limite et l'explique", () => {
    afficher([IMAGE_1, IMAGE_2], 2);

    const ajouter = screen.getByRole("button", { name: "Ajouter une image" });
    expect(ajouter).toBeDisabled();
    expect(ajouter).toHaveAttribute("title", "La galerie est limitée à 2 images.");
  });
});

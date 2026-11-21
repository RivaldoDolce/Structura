import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";

import { GalerieProjet } from "../galerie-projet";

/**
 * La galerie est une sélection ordonnée, pas un album : douze images, sans
 * doublon, sans la couverture. Ces tests fixent les gestes réels — ajouter,
 * monter, descendre, retirer — et l'exclusion de la couverture dans le
 * sélecteur, qui est la seule façon d'éviter un refus à l'enregistrement.
 */
const IMAGE_1 = MEDIAS_DEMO[0]!.id;
const IMAGE_2 = MEDIAS_DEMO[1]!.id;
const COUVERTURE = MEDIAS_DEMO[6]!.id;

function afficher(
  valeurs: string[] = [],
  peutChoisir = true,
  onChange = vi.fn<(valeurs: string[]) => void>()
) {
  render(
    <GalerieProjet
      medias={MEDIAS_DEMO}
      couvertureId={COUVERTURE}
      valeurs={valeurs}
      onChange={onChange}
      peutChoisir={peutChoisir}
    />
  );

  return { onChange };
}

describe("GalerieProjet", () => {
  it("dit l'absence d'image et propose d'en ajouter une", () => {
    afficher();

    expect(screen.getByText("Aucune image dans la galerie")).toBeVisible();
    expect(screen.getByRole("button", { name: "Ajouter une image" })).toBeEnabled();
  });

  it("ajoute une image choisie dans la médiathèque", async () => {
    const { onChange } = afficher();

    await userEvent.click(screen.getByRole("button", { name: "Ajouter une image" }));
    await userEvent.click(screen.getByRole("button", { name: /Choisir « table-reunion-salle-bois/ }));

    expect(onChange).toHaveBeenCalledWith([IMAGE_1]);
  });

  it("ne propose jamais la couverture dans le sélecteur", async () => {
    afficher();

    await userEvent.click(screen.getByRole("button", { name: "Ajouter une image" }));

    expect(
      screen.queryByRole("button", { name: /Choisir « villa-patio-padouk-facade/ })
    ).not.toBeInTheDocument();
  });

  it("monte, descend et retire une image dans l'ordre affiché", async () => {
    const { onChange } = afficher([IMAGE_1, IMAGE_2]);

    expect(screen.getByText("01")).toBeVisible();
    expect(screen.getByText("02")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Descendre l'image 1" }));
    expect(onChange).toHaveBeenLastCalledWith([IMAGE_2, IMAGE_1]);

    await userEvent.click(screen.getByRole("button", { name: "Retirer l'image 2" }));
    expect(onChange).toHaveBeenLastCalledWith([IMAGE_1]);
  });

  it("borne la galerie à douze images", () => {
    const douze = MEDIAS_DEMO.filter((media) => media.mimeType.startsWith("image/"))
      .slice(0, 12)
      .map((media) => media.id);
    expect(douze).toHaveLength(12);

    afficher(douze);

    const ajouter = screen.getByRole("button", { name: "Ajouter une image" });
    expect(ajouter).toBeDisabled();
    expect(ajouter).toHaveAttribute("title", "La galerie est limitée à 12 images.");
  });

  it("explique le refus de lecture de la médiathèque", () => {
    afficher([], false);

    expect(screen.getByText(/La médiathèque exige la permission de lecture/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Ajouter une image" })).not.toBeInTheDocument();
  });
});

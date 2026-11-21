import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";

import { ChoixCouverture } from "../choix-couverture";

/**
 * La couverture est facultative : le choix doit donc pouvoir se poser, se
 * changer et se retirer sans jamais laisser un identifiant orphelin.
 */
describe("ChoixCouverture", () => {
  it("propose de choisir une image quand aucune n'est posée", () => {
    render(
      <ChoixCouverture medias={MEDIAS_DEMO} valeur="" onChange={vi.fn()} peutChoisir />
    );

    expect(screen.getByText("Aucune couverture")).toBeVisible();
    expect(screen.getByRole("button", { name: "Choisir une image" })).toBeEnabled();
  });

  it("ouvre le sélecteur et remonte l'image choisie", async () => {
    const onChange = vi.fn();
    render(<ChoixCouverture medias={MEDIAS_DEMO} valeur="" onChange={onChange} peutChoisir />);

    await userEvent.click(screen.getByRole("button", { name: "Choisir une image" }));
    await userEvent.click(
      screen.getByRole("button", { name: /Choisir « table-reunion-salle-bois/ })
    );

    expect(onChange).toHaveBeenCalledWith("c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("montre la couverture posée et permet de la retirer", async () => {
    const onChange = vi.fn();
    render(
      <ChoixCouverture
        medias={MEDIAS_DEMO}
        valeur="c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01"
        onChange={onChange}
        peutChoisir
      />
    );

    expect(screen.getByText("table-reunion-salle-bois.webp")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Retirer la couverture" }));

    expect(onChange).toHaveBeenCalledWith("");
  });

  it("écarte du sélecteur les images déjà prises par la galerie", async () => {
    render(
      <ChoixCouverture
        medias={MEDIAS_DEMO}
        valeur=""
        onChange={vi.fn()}
        peutChoisir
        exclus={["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01"]}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Choisir une image" }));

    expect(
      screen.queryByRole("button", { name: /Choisir « table-reunion-salle-bois/ })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Choisir « macro-padouk/ })).toBeVisible();
  });

  it("adapte la description du sélecteur au domaine", async () => {
    render(
      <ChoixCouverture
        medias={MEDIAS_DEMO}
        valeur=""
        onChange={vi.fn()}
        peutChoisir
        descriptionSelecteur="Seules les images prêtes de la médiathèque peuvent illustrer un projet."
      />
    );

    await userEvent.click(screen.getByRole("button", { name: "Choisir une image" }));

    expect(
      screen.getByText("Seules les images prêtes de la médiathèque peuvent illustrer un projet.")
    ).toBeVisible();
  });

  it("explique l'absence de permission au lieu d'un bouton mort", () => {
    render(
      <ChoixCouverture medias={MEDIAS_DEMO} valeur="" onChange={vi.fn()} peutChoisir={false} />
    );

    expect(screen.queryByRole("button", { name: "Choisir une image" })).not.toBeInTheDocument();
    expect(screen.getByText(/permission de lecture/)).toBeVisible();
  });
});

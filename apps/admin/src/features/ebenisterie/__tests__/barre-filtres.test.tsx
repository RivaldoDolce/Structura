import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BarreFiltresProduits } from "../barre-filtres";

import type { FiltresProduits } from "@/schemas/ebenisterie";

const VIDES: FiltresProduits = {
  recherche: "",
  essence: null,
  statut: null,
};

describe("BarreFiltresProduits", () => {
  it("affiche les trois filtres", () => {
    render(
      <BarreFiltresProduits
        filtres={VIDES}
        resultats={0}
        total={0}
        onChangement={vi.fn()}
      />
    );
    expect(screen.getByLabelText("Recherche")).toBeInTheDocument();
    expect(screen.getByLabelText("Essence de bois")).toBeInTheDocument();
    expect(screen.getByLabelText("Statut")).toBeInTheDocument();
  });

  it("affiche le compteur de résultats", () => {
    render(
      <BarreFiltresProduits
        filtres={VIDES}
        resultats={3}
        total={6}
        onChangement={vi.fn()}
      />
    );
    expect(screen.getByText("3 sur 6")).toBeInTheDocument();
  });

  it("ne montre pas le bouton de réinitialisation quand aucun filtre n'est actif", () => {
    render(
      <BarreFiltresProduits
        filtres={VIDES}
        resultats={0}
        total={0}
        onChangement={vi.fn()}
      />
    );
    expect(screen.queryByRole("button", { name: /Réinitialiser les filtres/ })).not.toBeInTheDocument();
  });

  it("montre le bouton de réinitialisation et le appelle quand un filtre est actif", () => {
    const onChangement = vi.fn();
    render(
      <BarreFiltresProduits
        filtres={{ ...VIDES, recherche: " table" }}
        resultats={1}
        total={6}
        onChangement={onChangement}
      />
    );
    const bouton = screen.getByRole("button", { name: /Réinitialiser les filtres/ });
    expect(bouton).toBeInTheDocument();
    fireEvent.click(bouton);
    expect(onChangement).toHaveBeenCalledWith(VIDES);
  });

  it("appelle onChangement quand la recherche change", () => {
    const onChangement = vi.fn();
    render(
      <BarreFiltresProduits
        filtres={VIDES}
        resultats={0}
        total={0}
        onChangement={onChangement}
      />
    );
    const recherche = screen.getByLabelText("Recherche");
    fireEvent.input(recherche, { target: { value: "padouk" } });
    expect(onChangement).toHaveBeenCalledWith({
      ...VIDES,
      recherche: "padouk",
    });
  });

  it("appelle onChangement quand l'essence change", () => {
    const onChangement = vi.fn();
    render(
      <BarreFiltresProduits
        filtres={VIDES}
        resultats={0}
        total={0}
        onChangement={onChangement}
      />
    );
    const selecteur = screen.getByLabelText("Essence de bois");
    fireEvent.change(selecteur, { target: { value: "iroko" } });
    expect(onChangement).toHaveBeenCalledWith({
      ...VIDES,
      essence: "iroko",
    });
  });

  it("appelle onChangement quand le statut change", () => {
    const onChangement = vi.fn();
    render(
      <BarreFiltresProduits
        filtres={VIDES}
        resultats={0}
        total={0}
        onChangement={onChangement}
      />
    );
    const selecteur = screen.getByLabelText("Statut");
    fireEvent.change(selecteur, { target: { value: "PUBLIE" } });
    expect(onChangement).toHaveBeenCalledWith({
      ...VIDES,
      statut: "PUBLIE",
    });
  });
});
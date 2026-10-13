import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Topbar } from "../topbar";

/**
 * La topbar est le chrome de l'application : elle ne change pas d'écran, elle
 * donne accès aux commandes qui, elles, traversent les écrans. Chaque
 * contrôle y porte un nom accessible et une action unique.
 */
function afficher(theme: "light" | "dark" = "light") {
  const actions = {
    onOuvrirMenu: vi.fn(),
    onOuvrirPalette: vi.fn(),
    onBasculerTheme: vi.fn(),
  };
  render(<Topbar theme={theme} {...actions} />);
  return actions;
}

describe("Topbar", () => {
  it("donne accès à la navigation sur petit écran, par un bouton nommé", async () => {
    const utilisateur = userEvent.setup();
    const actions = afficher();

    await utilisateur.click(screen.getByRole("button", { name: /ouvrir la navigation/i }));
    expect(actions.onOuvrirMenu).toHaveBeenCalledTimes(1);
  });

  it("annonce la commande de recherche et son raccourci", async () => {
    const utilisateur = userEvent.setup();
    const actions = afficher();

    const bouton = screen.getByRole("button", { name: /rechercher/i });
    expect(bouton).toHaveTextContent("⌘");

    await utilisateur.click(bouton);
    expect(actions.onOuvrirPalette).toHaveBeenCalledTimes(1);
  });

  it("nomme la bascule de thème selon le thème courant, et l'action attendue", async () => {
    const utilisateur = userEvent.setup();
    const actions = afficher("light");

    const bascule = screen.getByRole("button", { name: /passer en thème sombre/i });
    await utilisateur.click(bascule);
    expect(actions.onBasculerTheme).toHaveBeenCalledTimes(1);
  });

  it("propose le thème clair quand le sombre est actif", () => {
    afficher("dark");
    expect(screen.getByRole("button", { name: /passer en thème clair/i })).toBeInTheDocument();
  });

  it("ne propose pas la bascule de thème en double", () => {
    afficher("light");
    expect(screen.getAllByRole("button", { name: /thème/i })).toHaveLength(1);
  });
});

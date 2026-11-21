import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { NAVIGATION } from "@/navigation/table-navigation";
import { cheminAdmin } from "@/navigation/chemins";

import type { RoleKey } from "@contracts/roles";

import { sessionPourRole } from "@/fixtures/session";
import { Sidebar } from "../sidebar";

/** Toutes les entrées de l'architecture, dans l'ordre de la table. */
const entrees = NAVIGATION.flatMap((groupe) => groupe.entrees);

/**
 * La sidebar est l'architecture du back-office rendue : elle dit ce que le
 * rôle peut atteindre, ce qui existe déjà, et où l'on se trouve. Trois règles
 * la gouvernent — un module interdit n'apparaît pas, un module non livré est
 * visible mais inerte, et la page courante est annoncée.
 */
function afficher(role: RoleKey, route = "/admin", onNavigation?: () => void) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Sidebar session={sessionPourRole(role)} onNavigation={onNavigation} />
    </MemoryRouter>
  );
}

describe("Sidebar", () => {
  it("expose une zone de navigation nommée, pas une simple liste de liens", () => {
    afficher("ADMIN");
    expect(screen.getByRole("navigation", { name: "Navigation principale" })).toBeInTheDocument();
  });

  it("nomme chaque groupe pour qu'un lecteur d'écran puisse s'y repérer", () => {
    afficher("ADMIN");
    expect(screen.getByRole("list", { name: "Structure" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Relation client" })).toBeInTheDocument();
  });

  it("n'expose à un chef de projet que ce que son rôle permet", () => {
    afficher("CHEF_DE_PROJET");
    const navigation = screen.getByRole("navigation", { name: "Navigation principale" });

    expect(within(navigation).getByText("Tableau de bord")).toBeInTheDocument();
    expect(within(navigation).getByText("Sections")).toBeInTheDocument();
    expect(within(navigation).queryByText("Paramètres")).not.toBeInTheDocument();
    expect(within(navigation).queryByText("Utilisateurs")).not.toBeInTheDocument();
  });

  it("retire toute la navigation à un client, rôle exclu du back-office", () => {
    afficher("CLIENT");
    expect(screen.getByRole("navigation")).toBeEmptyDOMElement();
  });

  it("rend un module livré cliquable, et un module non livré visible mais inerte", () => {
    afficher("ADMIN");

    const livrees = entrees.filter((entree) => entree.disponible && entree.route !== "/");
    expect(livrees.length).toBeGreaterThan(0);
    for (const entree of livrees) {
      expect(screen.getByRole("link", { name: entree.libelle })).toHaveAttribute(
        "href",
        cheminAdmin(entree.route)
      );
    }

    const nonLivrees = entrees.filter((entree) => !entree.disponible);
    expect(nonLivrees.length).toBeGreaterThan(0);
    for (const entree of nonLivrees) {
      expect(screen.queryByRole("link", { name: entree.libelle })).not.toBeInTheDocument();
      const ligne = screen.getByText(entree.libelle).closest("li");
      expect(ligne).toHaveAttribute("aria-disabled", "true");
      expect(ligne).toHaveTextContent("Bientôt");
    }
  });

  it("annonce la page courante", () => {
    afficher("ADMIN", "/admin");
    expect(screen.getByRole("link", { name: "Tableau de bord" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("reconnaît la racine même avec une barre finale", () => {
    afficher("ADMIN", "/admin/");
    expect(screen.getByRole("link", { name: "Tableau de bord" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("ferme le tiroir mobile après un choix : la navigation doit rester à portée", async () => {
    const utilisateur = userEvent.setup();
    const onNavigation = vi.fn();
    afficher("ADMIN", "/admin", onNavigation);

    await utilisateur.click(screen.getByRole("link", { name: "Tableau de bord" }));
    expect(onNavigation).toHaveBeenCalledTimes(1);
  });

  it("affiche l'identité et le rôle de l'opérateur", () => {
    afficher("SUPER_ADMIN");
    expect(screen.getByText("Aïssa Mballa")).toBeInTheDocument();
    expect(screen.getByText(/Super administrateur/)).toBeInTheDocument();
  });
});

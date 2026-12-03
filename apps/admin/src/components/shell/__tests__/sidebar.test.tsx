import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { NAVIGATION } from "@/navigation/table-navigation";
import { cheminAdmin } from "@/navigation/chemins";

import type { RoleKey } from "@contracts/roles";

import { permissionsDu } from "@contracts/permissions";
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

  it("rend chaque module livré cliquable, sans étiquette d'attente", () => {
    afficher("ADMIN");

    const livrees = entrees.filter((entree) => entree.disponible && entree.route !== "/");
    expect(livrees.length).toBeGreaterThan(0);
    for (const entree of livrees) {
      expect(screen.getByRole("link", { name: entree.libelle })).toHaveAttribute(
        "href",
        cheminAdmin(entree.route)
      );
    }

    expect(entrees.filter((entree) => !entree.disponible)).toHaveLength(0);
    expect(screen.queryByText("Bientôt")).not.toBeInTheDocument();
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
    expect(screen.getByText("Samuel Talla")).toBeInTheDocument();
    expect(screen.getByText(/Super administrateur/)).toBeInTheDocument();
  });

  it("donne à lire les droits de la session depuis le cartouche", async () => {
    // La question « qu'est-ce que je peux faire ? » doit se répondre sans
    // ouvrir un écran : le cartouche de session est la seule place que
    // l'opérateur cherche du regard pour savoir qui il est ici.
    const utilisateur = userEvent.setup();
    afficher("SUPER_ADMIN");

    const cartouche = screen.getByRole("button", { name: /Samuel Talla/ });
    expect(cartouche).toHaveAttribute("aria-expanded", "false");

        await utilisateur.click(cartouche);

    expect(cartouche).toHaveAttribute("aria-expanded", "true");
    const droits = screen.getByRole("group", { name: "Droits de la session" });
    expect(within(droits).getByText("Pilotage")).toBeInTheDocument();
    expect(within(droits).getByText("Consulter le tableau de bord")).toBeInTheDocument();
    expect(within(droits).getByText("Gérer les rôles")).toBeInTheDocument();
  });

  it("ne liste que les droits réellement accordés", async () => {
    const utilisateur = userEvent.setup();
    afficher("CHEF_DE_PROJET");

    await utilisateur.click(screen.getByRole("button", { name: /Samuel Talla/ }));

    const droits = screen.getByRole("group", { name: "Droits de la session" });
    expect(within(droits).getByText("Chantiers")).toBeInTheDocument();
    expect(within(droits).queryByText("Administration")).not.toBeInTheDocument();
    expect(within(droits).queryByText("Gérer les rôles")).not.toBeInTheDocument();
  });

  it("annonce le nombre de droits avant de les dérouler", () => {
    // Le compte est visible plié : l'opérateur sait d'un coup d'œil s'il tient
    // une clé ou un trousseau, sans avoir à ouvrir la liste.
    afficher("SUPER_ADMIN");

    expect(
      screen.getByText(new RegExp(`${permissionsDu("SUPER_ADMIN").length} droits`))
    ).toBeInTheDocument();
  });
});

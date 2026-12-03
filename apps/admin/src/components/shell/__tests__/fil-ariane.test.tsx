import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FilAriane } from "../fil-ariane";

/**
 * Le fil d'Ariane situe l'écran dans l'architecture. Sur une route inconnue il
 * se tait : un fil qui montre un intitulé inventé vaut moins qu'un fil absent.
 */
function afficher(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <FilAriane />
    </MemoryRouter>
  );
}

describe("FilAriane", () => {
  it("situe l'écran courant dans sa hiérarchie", () => {
    afficher("/admin/structure/sections");

    expect(screen.getByRole("navigation", { name: "Fil d'Ariane" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Accueil" })).toHaveAttribute("href", "/admin");
    expect(screen.getByText("Structure")).toBeInTheDocument();
  });

  it("marque la page courante sans la transformer en lien", () => {
    afficher("/admin/structure/sections");

    const courant = screen.getByText("Sections");
    expect(courant).toHaveAttribute("aria-current", "page");
    expect(courant.closest("a")).toBeNull();
  });

  it("n'affiche aucun lien sur la page d'accueil : elle est sa propre racine", () => {
    afficher("/admin");

    expect(screen.getByText("Tableau de bord")).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("se tait sur une route qu'il ne connaît pas", () => {
    const { container } = afficher("/admin/une/page/inconnue");
    expect(container).toBeEmptyDOMElement();
  });

  it("garde le parent cliquable sur une page de création", () => {
    afficher("/admin/contenu/portfolio/nouveau");

    expect(screen.getByRole("link", { name: "Portfolio" })).toHaveAttribute(
      "href",
      "/admin/contenu/portfolio"
    );
    expect(screen.getByText("Nouveau")).toHaveAttribute("aria-current", "page");
  });

  it("nomme un détail par un libellé neutre, sans inventer son contenu", () => {
    afficher("/admin/contenus/0f1e2d3a-0001-4c5d-8e9f-000000000001");

    expect(screen.getByRole("link", { name: "Contenus" })).toHaveAttribute(
      "href",
      "/admin/contenus"
    );
    expect(screen.getByText("Détail")).toHaveAttribute("aria-current", "page");
  });

  it("suit une hiérarchie imbriquée déclarée par la navigation", () => {
    // Les catégories d'une section sont le module « Catégories », pas
    // « Sections » : le fil doit le dire, lui aussi.
    afficher("/admin/structure/sections/0f1e2d3a-0001-4c5d-8e9f-000000000001/categories");

    expect(screen.getByText("Catégories")).toHaveAttribute("aria-current", "page");
    expect(screen.queryByText("Sections")).not.toBeInTheDocument();
  });

  it("se tait sur une adresse que la navigation ne déclare pas", () => {
    const { container } = afficher("/admin/structure/sections/inconnu/sous-ecran");
    expect(container).toBeEmptyDOMElement();
  });
});

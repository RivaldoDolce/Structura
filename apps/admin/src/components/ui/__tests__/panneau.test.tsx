import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Panneau } from "../panneau";

/**
 * Le panneau est l'unité de composition du tableau de bord. Son titre doit
 * s'inscrire dans la hiérarchie des titres de la page — un lecteur d'écran
 * parcourt l'écran par titres, et un `div` avec une grosse police n'en est
 * pas un.
 */
describe("Panneau", () => {
  it("expose son titre comme titre de niveau 2, sous le titre de page", () => {
    render(<Panneau titre="Actions prioritaires">Suite</Panneau>);
    expect(
      screen.getByRole("heading", { level: 2, name: "Actions prioritaires" })
    ).toBeInTheDocument();
  });

  it("descend d'un niveau quand la page l'impose", () => {
    render(
      <Panneau titre="Détail" niveauTitre={3}>
        Suite
      </Panneau>
    );
    expect(screen.getByRole("heading", { level: 3, name: "Détail" })).toBeInTheDocument();
  });

  it("relie la zone de contenu à son titre, par un identifiant unique même si deux panneaux portent le même titre", () => {
    const { container } = render(
      <>
        <Panneau titre="Journal">Suite</Panneau>
        <Panneau titre="Journal">Encore</Panneau>
      </>
    );

    const zones = container.querySelectorAll("section");
    expect(zones).toHaveLength(2);

    const identifiants = Array.from(zones, (zone) => zone.getAttribute("aria-labelledby"));
    expect(identifiants[0]).toBeTruthy();
    expect(identifiants[0]).not.toBe(identifiants[1]);

    for (const identifiant of identifiants) {
      expect(document.getElementById(identifiant ?? "")).toHaveTextContent("Journal");
    }
  });

  it("rend une action secondaire à côté du titre sans l'exposer deux fois", () => {
    render(
      <Panneau titre="Journal" action={<button type="button">Tout voir</button>}>
        Suite
      </Panneau>
    );
    expect(screen.getByRole("button", { name: "Tout voir" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { name: "Journal" })).toHaveLength(1);
  });

  it("accepte un panneau sans titre pour les zones purement graphiques", () => {
    render(<Panneau>Éléments</Panneau>);
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});

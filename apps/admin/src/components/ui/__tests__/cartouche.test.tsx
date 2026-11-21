import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Cartouche } from "../cartouche";

/**
 * Le cartouche est la signature du back-office (plan §9) : un bandeau mono qui
 * dit, d'un coup d'œil, de quelle ressource il s'agit, dans quel état, sur
 * quelles mesures. Il doit rester une description, pas une décoration : tout ce
 * qu'il porte est écrit, donc lisible sans la couleur et sans la mono.
 */
describe("Cartouche", () => {
  it("écrit la référence, l'état et la date de mise à jour", () => {
    render(
      <Cartouche
        reference="Médiathèque"
        statut="14 actifs"
        misAJour="2026-10-12T08:20:00.000Z"
        mesures={[{ libelle: "Poids", valeur: "889 Ko" }]}
      />
    );

    expect(screen.getByText("Réf")).toBeInTheDocument();
    expect(screen.getByText("Médiathèque")).toBeInTheDocument();
    expect(screen.getByText("Statut")).toBeInTheDocument();
    expect(screen.getByText("14 actifs")).toBeInTheDocument();
    expect(screen.getByText("12/10/2026")).toBeInTheDocument();
  });

  it("associe chaque mesure à son intitulé, comme une définition", () => {
    render(
      <Cartouche
        reference="Médiathèque"
        statut="14 actifs"
        misAJour={null}
        mesures={[
          { libelle: "Images", valeur: "12" },
          { libelle: "Documents", valeur: "2" },
        ]}
      />
    );

    const mesures = screen.getByRole("group", { name: "Mesures" });
    expect(within(mesures).getByText("Images")).toBeInTheDocument();
    expect(within(mesures).getByText("12")).toBeInTheDocument();
    expect(within(mesures).getByText("Documents")).toBeInTheDocument();
    expect(within(mesures).getByText("2")).toBeInTheDocument();
  });

  it("écrit « — » quand la ressource n'a pas de date, plutôt que de taire le champ", () => {
    render(<Cartouche reference="Médiathèque" statut="Aucun actif" misAJour={null} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("rend la note d'état, sans la confondre avec une mesure", () => {
    render(
      <Cartouche
        reference="Médiathèque"
        statut="14 actifs"
        misAJour="2026-10-12T08:20:00.000Z"
        note="Les imports déposés ne sont pas conservés par la démonstration."
      />
    );

    expect(
      screen.getByText("Les imports déposés ne sont pas conservés par la démonstration.")
    ).toBeInTheDocument();
  });
});
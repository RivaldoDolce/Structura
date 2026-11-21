import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Case } from "../case";

/**
 * La case à cocher porte une décision, pas une préférence : son libellé est un
 * intitulé, sa description explique l'effet, et l'erreur est annoncée comme
 * pour un champ texte. Trois informations distinctes, trois éléments.
 */
describe("Case", () => {
  it("associe le libellé à la case, et pas seulement à son texte", () => {
    render(<Case id="navigation" label="Afficher dans la navigation" />);
    expect(screen.getByRole("checkbox", { name: "Afficher dans la navigation" })).toHaveAttribute(
      "id",
      "navigation"
    );
  });

  it("relie la description à la case pour qu'elle soit lue avec l'intitulé", () => {
    render(
      <Case
        id="navigation"
        label="Afficher dans la navigation"
        indice="Décochez pour garder la section en ligne sans la faire figurer au menu."
      />
    );

    const caseACocher = screen.getByRole("checkbox", { name: "Afficher dans la navigation" });
    const identifiants = (caseACocher.getAttribute("aria-describedby") ?? "").split(" ");
    expect(identifiants).toContain("navigation-indice");
    expect(screen.getByText(/garder la section en ligne/i)).toHaveAttribute(
      "id",
      "navigation-indice"
    );
  });

  it("annonce une erreur sans se reposer sur la couleur", () => {
    render(<Case id="navigation" label="Afficher dans la navigation" erreur="Choix requis" />);

    const caseACocher = screen.getByRole("checkbox", { name: "Afficher dans la navigation" });
    expect(caseACocher).toHaveAttribute("aria-invalid", "true");
    expect(caseACocher.getAttribute("aria-describedby")).toContain("navigation-erreur");
  });
});

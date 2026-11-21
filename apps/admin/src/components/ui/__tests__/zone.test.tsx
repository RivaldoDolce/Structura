import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Zone } from "../zone";

/**
 * La zone de texte long répond aux mêmes exigences que le champ court :
 * libellé visible, erreur annoncée, indication reliée. Ce qui change est
 * l'usage — on y écrit un paragraphe, on ne le relit pas au caractère près.
 */
describe("Zone", () => {
  it("associe le libellé visible à la zone de saisie", () => {
    render(<Zone id="description" label="Description" />);
    expect(screen.getByLabelText("Description")).toHaveAttribute("id", "description");
  });

  it("relie l'erreur et l'indication à la zone", () => {
    render(
      <Zone
        id="description"
        label="Description"
        indice="Deux phrases suffisent."
        erreur="Trop long"
      />
    );

    const zone = screen.getByLabelText("Description");
    expect(zone).toHaveAttribute("aria-invalid", "true");

    const identifiants = (zone.getAttribute("aria-describedby") ?? "").split(" ");
    expect(identifiants).toContain("description-indice");
    expect(identifiants).toContain("description-erreur");
  });

  it("porte la mention obligatoire quand elle est demandée", () => {
    render(<Zone id="resume" label="Résumé" obligatoire />);
    expect(screen.getByLabelText(/^Résumé/)).toHaveAttribute("aria-required", "true");
  });
});

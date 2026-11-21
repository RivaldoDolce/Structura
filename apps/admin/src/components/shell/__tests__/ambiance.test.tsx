import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Ambiance } from "../ambiance";

/**
 * La couche d'ambiance est purement décorative : elle ne doit jamais entrer
 * dans l'arbre d'accessibilité ni capter un clic. Un halo derrière le contenu
 * est une lumière, pas un contrôle.
 */
describe("Ambiance", () => {
  it("reste invisible pour l'accessibilité et n'expose aucun contrôle", () => {
    const { container } = render(<Ambiance />);

    const racine = container.firstElementChild as HTMLElement;
    expect(racine).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("a, button, input, select, textarea")).toBeNull();
  });

  it("ne pose aucune couleur en dur : tout vient des jetons du thème", () => {
    const { container } = render(<Ambiance />);
    const html = container.innerHTML;

    expect(html).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });
});

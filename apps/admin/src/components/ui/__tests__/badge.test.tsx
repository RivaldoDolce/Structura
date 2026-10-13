import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Badge } from "../badge";

/**
 * Le badge porte un statut de données : il dit l'état en texte, la couleur
 * ne fait que le confirmer. Un statut qu'on ne peut lire qu'en distinguant
 * deux teintes serait illisible pour un daltonien comme en export imprimé.
 */
describe("Badge", () => {
  it("rend le statut en texte, annoncé comme du contenu", () => {
    render(<Badge ton="succes">Publié</Badge>);
    expect(screen.getByText("Publié")).toBeInTheDocument();
  });

  it("classe le ton par défaut comme neutre, sans présumer du sens", () => {
    render(<Badge>En attente</Badge>);
    expect(screen.getByText("En attente")).toHaveAttribute("data-ton", "neutre");
  });

  it("porte le ton demandé pour que le style suive la sémantique", () => {
    render(<Badge ton="attention">Brouillon</Badge>);
    expect(screen.getByText("Brouillon")).toHaveAttribute("data-ton", "attention");
  });
});

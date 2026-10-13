import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Bouton } from "../bouton";

/**
 * Le bouton porte l'essentiel du back-office : il doit rester identifiable
 * par sa variante, annoncé par son libellé, et inerte pendant un
 * envoi — un double clic qui déclenche deux écritures est un défaut
 * fonctionnel, pas un détail d'interface.
 */
describe("Bouton", () => {
  it("rend un bouton inerte par défaut, sans soumettre de formulaire par inadvertance", () => {
    render(<Bouton>Enregistrer</Bouton>);
    const bouton = screen.getByRole("button", { name: "Enregistrer" });
    expect(bouton).toHaveAttribute("type", "button");
    expect(bouton).toHaveAttribute("data-variante", "primaire");
    expect(bouton).not.toBeDisabled();
  });

  it("signale un envoi en cours et devient inopérant pendant la durée", async () => {
    const utilisateur = userEvent.setup();
    const declencheur = vi.fn();
    render(
      <Bouton chargement onClick={declencheur}>
        Publier
      </Bouton>
    );

    const bouton = screen.getByRole("button", { name: "Publier" });
    expect(bouton).toHaveAttribute("aria-busy", "true");
    expect(bouton).toBeDisabled();

    await utilisateur.click(bouton);
    expect(declencheur).not.toHaveBeenCalled();
  });

  it("conserve le libellé visible pendant le chargement : la largeur ne saute pas", () => {
    render(<Bouton chargement>Publier</Bouton>);
    expect(screen.getByRole("button")).toHaveTextContent("Publier");
  });

  it("masque l'icône aux lecteurs d'écran : le texte dit déjà l'action", () => {
    render(<Bouton icone={<span data-testid="icône">✓</span>}>Valider</Bouton>);
    expect(screen.getByTestId("icône").parentElement).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("button", { name: "Valider" })).toBeInTheDocument();
  });

  it("respecte le type imposé par l'appelant", () => {
    render(<Bouton type="submit">Envoyer</Bouton>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });

  it("affiche la variante demandée", () => {
    render(
      <>
        <Bouton variante="danger">Supprimer</Bouton>
        <Bouton variante="secondaire">Annuler</Bouton>
      </>
    );
    expect(screen.getByRole("button", { name: "Supprimer" })).toHaveAttribute(
      "data-variante",
      "danger"
    );
    expect(screen.getByRole("button", { name: "Annuler" })).toHaveAttribute(
      "data-variante",
      "secondaire"
    );
  });
});

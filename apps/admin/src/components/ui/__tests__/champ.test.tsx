import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Champ } from "../champ";

/**
 * Un champ de formulaire admin est toujours accompagné d'un libellé visible
 * et d'une erreur annoncée : la couleur seule ne dit jamais qu'un champ est
 * invalide, et un placeholder n'est pas un libellé.
 */
describe("Champ", () => {
  it("associe le libellé visible au champ de saisie", () => {
    render(<Champ id="email" label="Adresse électronique" />);
    expect(screen.getByLabelText("Adresse électronique")).toHaveAttribute("id", "email");
  });

  it("n'utilise jamais le texte de saisie comme substitut de libellé", () => {
    render(<Champ id="email" label="Adresse électronique" />);
    const champ = screen.getByLabelText("Adresse électronique");
    expect(champ).not.toHaveAttribute("placeholder");
  });

  it("relie l'erreur au champ pour qu'elle soit lue à la saisie", () => {
    render(<Champ id="email" label="Adresse électronique" erreur="Adresse requise" />);

    const champ = screen.getByLabelText("Adresse électronique");
    expect(champ).toHaveAttribute("aria-invalid", "true");

    const identifiants = (champ.getAttribute("aria-describedby") ?? "").split(" ");
    expect(identifiants).toContain("email-erreur");
    expect(screen.getByText("Adresse requise")).toHaveAttribute("id", "email-erreur");
  });

  it("ne déclare aucune erreur quand tout va bien", () => {
    render(<Champ id="email" label="Adresse électronique" />);
    expect(screen.getByLabelText("Adresse électronique")).not.toHaveAttribute("aria-invalid");
    expect(screen.getByLabelText("Adresse électronique")).not.toHaveAttribute("aria-describedby");
  });

  it("demande une valeur obligatoire de façon explicite", () => {
    render(<Champ id="nom" label="Nom" obligatoire />);
    const champ = screen.getByLabelText(/^Nom/);
    expect(champ).toHaveAttribute("aria-required", "true");
  });

  it("liaise une indication d'usage sans l'écraser sous l'erreur", () => {
    render(
      <Champ
        id="email"
        label="Adresse électronique"
        indice="Utilisée pour la connexion"
        erreur="Adresse invalide"
      />
    );
    const champ = screen.getByLabelText("Adresse électronique");
    const identifiants = (champ.getAttribute("aria-describedby") ?? "").split(" ");
    expect(identifiants).toContain("email-indice");
    expect(identifiants).toContain("email-erreur");
  });
});

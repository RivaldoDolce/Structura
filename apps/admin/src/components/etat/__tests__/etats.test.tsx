import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ErreurRepository } from "@/repositories/erreur-repository";

import { EtatChargement, EtatErreur, EtatInterdit, EtatIntrouvable, EtatVide } from "..";

/**
 * Les états non-happy sont écrits avant le happy path (cahier §47) : un
 * écran ne se juge pas à sa meilleure minute mais à sa pire. Chacun dit où
 * l'on est et quoi faire ensuite — jamais « Une erreur est survenue » sans
 * suite, jamais un écran blanc.
 */
describe("état de chargement", () => {
  it("annonce le chargement aux lecteurs d'écran sans figer leur lecteur sur des os", () => {
    const { container } = render(<EtatChargement libelle="Chargement du tableau de bord" />);
    expect(screen.getByRole("status")).toHaveTextContent("Chargement du tableau de bord");
    // Les squelettes sont masqués : ils n'ont ni forme ni signification.
    expect(container.querySelectorAll("[aria-hidden='true']").length).toBeGreaterThan(0);
  });
});

describe("état vide", () => {
  it("dit ce qui manque et propose une issue", () => {
    render(
      <EtatVide
        titre="Aucun lead pour l'instant"
        message="Les demandes reçues apparaîtront ici."
        action={<button type="button">Actualiser</button>}
      />
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "Aucun lead pour l'instant" })
    ).toBeInTheDocument();
    expect(screen.getByText("Les demandes reçues apparaîtront ici.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Actualiser" })).toBeInTheDocument();
  });

  it("reste compréhensible sans action proposée", () => {
    render(<EtatVide titre="Rien à traiter" message="Tout est à jour." />);
    expect(screen.getByRole("heading", { name: "Rien à traiter" })).toBeInTheDocument();
  });
});

describe("état d'erreur", () => {
  it("adresse une phrase d'exploitation, pas un code de transport", () => {
    render(<EtatErreur />);
    expect(screen.getByRole("heading", { name: "Le service ne répond pas" })).toBeInTheDocument();
    expect(screen.getByText(/Réessayez dans un instant/)).toBeInTheDocument();
  });

  it("propose de réessayer et transmet le clic", async () => {
    const utilisateur = userEvent.setup();
    const relance = vi.fn();
    render(<EtatErreur relance={relance} />);

    await utilisateur.click(screen.getByRole("button", { name: /réessayer/i }));
    expect(relance).toHaveBeenCalledTimes(1);
  });

  it("distingue une session expirée d'une panne de service", () => {
    render(<EtatErreur erreur={new ErreurRepository("UNAUTHORIZED", "401")} />);

    expect(screen.getByRole("heading", { name: "Session expirée" })).toBeInTheDocument();
    expect(screen.getByText(/Reconnectez-vous/)).toBeInTheDocument();
  });

  it("n'invite pas à réessayer quand rien ne peut relancer la requête", () => {
    render(<EtatErreur />);
    expect(screen.queryByRole("button", { name: /réessayer/i })).not.toBeInTheDocument();
  });
});

describe("état d'interdit", () => {
  it("explique le refus et propose de revenir, sans bouton « réessayer »", () => {
    render(<EtatInterdit />);
    expect(screen.getByRole("heading", { name: "Permission insuffisante" })).toBeInTheDocument();
    expect(screen.getByText(/ne permet pas d'accéder/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /réessayer/i })).not.toBeInTheDocument();
  });

  it("renvoie à l'accueil quand une action de repli est fournie", async () => {
    const utilisateur = userEvent.setup();
    const retour = vi.fn();
    render(<EtatInterdit retour={retour} />);

    await utilisateur.click(screen.getByRole("button", { name: /tableau de bord/i }));
    expect(retour).toHaveBeenCalledTimes(1);
  });
});

describe("état introuvable", () => {
  it("dit que la ressource n'existe plus et propose de rentrer", async () => {
    const utilisateur = userEvent.setup();
    const retour = vi.fn();
    render(<EtatIntrouvable retour={retour} />);

    expect(screen.getByRole("heading", { name: "Page introuvable" })).toBeInTheDocument();
    await utilisateur.click(screen.getByRole("button", { name: /retour/i }));
    expect(retour).toHaveBeenCalledTimes(1);
  });
});

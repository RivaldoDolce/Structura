import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { sessionPourRole } from "@/fixtures/session";

import { AdminShell } from "../admin-shell";

/**
 * Le shell est la seule chose qui ne change pas d'écran. Il doit donc être
 * discret, complet et jamais piéger : une zone principale atteignable au
 * clavier, un tiroir qui se referme, un raccourci qui obéit.
 */
function afficher(role: Parameters<typeof sessionPourRole>[0] = "ADMIN") {
  const contenu = <p>Contenu de l'écran</p>;
  render(
    <MemoryRouter initialEntries={["/admin"]}>
      <AdminShell session={sessionPourRole(role)}>{contenu}</AdminShell>
    </MemoryRouter>
  );
  return { contenu };
}

describe("AdminShell", () => {
  it("pose les trois repères d'une page d'application", () => {
    afficher();
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(
      screen.getAllByRole("navigation", { name: "Navigation principale" }).length
    ).toBeGreaterThan(0);
  });

  it("propose un lien d'évitement vers le contenu, pour la navigation au clavier", () => {
    afficher();
    const lien = screen.getByRole("link", { name: "Aller au contenu principal" });
    expect(lien).toHaveAttribute("href", "#contenu");
    expect(screen.getByRole("main")).toHaveAttribute("id", "contenu");
  });

  it("place le contenu de l'écran dans la zone principale", () => {
    afficher();
    expect(within(screen.getByRole("main")).getByText("Contenu de l'écran")).toBeInTheDocument();
  });

  it("ouvre et referme le tiroir de navigation au clavier", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await utilisateur.click(screen.getByRole("button", { name: /ouvrir la navigation/i }));
    const tiroir = screen.getByRole("dialog");
    expect(
      within(tiroir).getByRole("navigation", { name: "Navigation principale" })
    ).toBeInTheDocument();

    await utilisateur.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ferme le tiroir après un choix de destination", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    await utilisateur.click(screen.getByRole("button", { name: /ouvrir la navigation/i }));
    await utilisateur.click(screen.getByRole("link", { name: "Tableau de bord" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("répond à ⌘K et à Ctrl+K", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    await utilisateur.keyboard("{Control>}k{/Control}");
    expect(screen.getByRole("dialog", { name: "Recherche d'écran" })).toBeInTheDocument();

    await utilisateur.keyboard("{Escape}");

    await utilisateur.keyboard("{Meta>}k{/Meta}");
    expect(screen.getByRole("dialog", { name: "Recherche d'écran" })).toBeInTheDocument();
  });

  it("ignore le raccourci pendant une saisie de texte", async () => {
    const utilisateur = userEvent.setup();
    const contenu = <input aria-label="Recherche" />;
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <AdminShell session={sessionPourRole("ADMIN")}>{contenu}</AdminShell>
      </MemoryRouter>
    );

    await utilisateur.click(screen.getByLabelText("Recherche"));
    await utilisateur.keyboard("k");

    expect(screen.queryByRole("dialog", { name: "Recherche d'écran" })).not.toBeInTheDocument();
  });

  it("bascule le thème depuis la topbar", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    const bascule = screen.getByRole("button", { name: /passer en thème sombre/i });
    await utilisateur.click(bascule);

    expect(screen.getByRole("button", { name: /passer en thème clair/i })).toBeInTheDocument();
  });

  it("affiche le profil de l'opérateur dans la zone de navigation", () => {
    afficher("SUPER_ADMIN");
    expect(screen.getAllByText("Aïssa Mballa").length).toBeGreaterThan(0);
  });
});

describe("AdminShell — rôle sans aucun accès", () => {
  it("n'ouvre aucun écran et l'explique, plutôt que d'afficher un back-office vide", () => {
    afficher("CLIENT");

    expect(screen.queryByText("Contenu de l'écran")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Permission insuffisante" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Navigation principale" })).toBeNull();
  });
});

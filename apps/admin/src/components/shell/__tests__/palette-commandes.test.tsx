import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { filtrerEntrees } from "@/permissions/filtrer-navigation";
import { NAVIGATION } from "@/navigation/table-navigation";
import { sessionPourRole } from "@/fixtures/session";

import { PaletteCommandes } from "../palette-commandes";

/**
 * La palette est le raccourci clavier de la navigation. Elle ne doit proposer
 * que ce qui existe : un écran « bientôt » dans une palette de commandes
 * ferait perdre le temps de l'opérateur pour une promesse.
 */
const entrees = NAVIGATION.flatMap((groupe) => groupe.entrees);

function afficher(role: Parameters<typeof sessionPourRole>[0] = "ADMIN") {
  const onFermer = vi.fn();
  const utils = render(
    <MemoryRouter initialEntries={["/admin"]}>
      <PaletteCommandes session={sessionPourRole(role)} ouverte onFermer={onFermer} />
    </MemoryRouter>
  );
  return { ...utils, onFermer };
}

describe("PaletteCommandes", () => {
  it("ne rend rien tant qu'elle est fermée", () => {
    render(
      <MemoryRouter>
        <PaletteCommandes session={sessionPourRole("ADMIN")} ouverte={false} onFermer={vi.fn()} />
      </MemoryRouter>
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("ouvre sur un champ de recherche nommé", () => {
    afficher();
    expect(screen.getByRole("dialog", { name: "Recherche d'écran" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Rechercher un écran" })).toBeInTheDocument();
  });

  it("ne propose que des écrans livrés : pas de promesse en menu", () => {
    afficher();
    expect(screen.getByRole("link", { name: /tableau de bord/i })).toBeInTheDocument();
    // Livré dans le lot 3A : la médiathèque est donc un lien, pas une promesse.
    expect(screen.getByRole("link", { name: /médiathèque/i })).toBeInTheDocument();
    // Livré dans le lot 3C : le portfolio est un écran, pas une étiquette.
    expect(screen.getByRole("link", { name: /portfolio/i })).toBeInTheDocument();
    expect(screen.queryByText("Paramètres")).not.toBeInTheDocument();
  });

  it("respecte les droits du rôle dans ses résultats", () => {
    afficher("CHEF_DE_PROJET");

    // Deux filtres se composent : la livraison réelle, puis les droits du
    // rôle. La palette ne propose donc que ce que l'opérateur peut ouvrir
    // maintenant.
    const attendues = filtrerEntrees(entrees, "CHEF_DE_PROJET").filter(
      (entree) => entree.disponible
    );
    const liens = screen.getAllByRole("link");
    expect(liens).toHaveLength(attendues.length);
    for (const entree of attendues) {
      expect(screen.getByRole("link", { name: entree.libelle })).toBeInTheDocument();
    }
  });

  it("filtre sur la saisie, sans distinction de casse", async () => {
    const utilisateur = userEvent.setup();
    afficher();
    const champ = screen.getByRole("textbox", { name: "Rechercher un écran" });

    await utilisateur.type(champ, "TABLEAU");
    expect(screen.getByRole("link", { name: /tableau de bord/i })).toBeInTheDocument();

    await utilisateur.clear(champ);
    await utilisateur.type(champ, "zzz");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText(/aucun écran ne correspond/i)).toBeInTheDocument();
  });

  it("se ferme au clavier, comme toute couche modale", async () => {
    const utilisateur = userEvent.setup();
    const { onFermer } = afficher();

    await utilisateur.keyboard("{Escape}");
    expect(onFermer).toHaveBeenCalled();
  });

  it("se ferme après un choix, et le lien pointe bien vers l'écran", async () => {
    const utilisateur = userEvent.setup();
    const { onFermer } = afficher();

    const lien = screen.getByRole("link", { name: /tableau de bord/i });
    expect(lien).toHaveAttribute("href", "/admin");

    await utilisateur.click(lien);
    expect(onFermer).toHaveBeenCalled();
  });

  it("repart d'une recherche vide à chaque ouverture", async () => {
    const utilisateur = userEvent.setup();
    const { unmount } = afficher();
    const champ = screen.getByRole("textbox", { name: "Rechercher un écran" });
    await utilisateur.type(champ, "zzz");
    expect(screen.getByText(/aucun écran ne correspond/i)).toBeInTheDocument();

    unmount();
    afficher();
    expect(screen.getByRole("textbox", { name: "Rechercher un écran" })).toHaveValue("");
  });
});

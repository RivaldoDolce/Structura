import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { permissionsDu } from "@contracts/permissions";

import { cheminAdmin } from "@/navigation/chemins";
import { NAVIGATION } from "@/navigation/table-navigation";

import { BarreOnglets } from "../barre-onglets";

import type { ModuleId } from "@/types/navigation";

/**
 * La barre d'onglets est la navigation première sur téléphone : elle ne peut
 * ni afficher un écran que le rôle n'a pas le droit d'ouvrir, ni disparaître
 * sans laisser de sortie.
 */
const CANDIDATS: readonly ModuleId[] = ["dashboard", "leads", "devis", "chantiers"];

const ENTREES_PAR_ID = new Map(
  NAVIGATION.flatMap((groupe) => groupe.entrees).map((entree) => [entree.id, entree] as const)
);

function afficher(role: "ADMIN" | "CLIENT" | "CHEF_DE_PROJET", chemin = "/admin") {
  return render(
    <MemoryRouter initialEntries={[chemin]}>
      <BarreOnglets role={role} />
    </MemoryRouter>
  );
}

describe("BarreOnglets", () => {
  it("offre quatre onglets et une sortie « Plus » à un administrateur", () => {
    afficher("ADMIN");

    const barre = screen.getByRole("navigation", { name: "Navigation rapide" });
    expect(screen.getAllByRole("link", { name: /Tableau de bord|Leads|Devis|Chantiers/ })).toHaveLength(
      4
    );
    expect(barre).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Plus" })).toBeInTheDocument();
  });

  it("n'affiche aucun onglet que le rôle ne peut pas ouvrir", () => {
    // Le contrat est vérifié pour chaque rôle, y compris celui qui n'a le
    // droit à aucune des quatre destinations : la barre ne s'invente pas.
    for (const role of ["ADMIN", "CHEF_DE_PROJET", "CLIENT"] as const) {
      const { unmount } = afficher(role);
      const hrefs = screen.queryAllByRole("link").map((lien) => lien.getAttribute("href"));
      const permissions = new Set(permissionsDu(role));

      for (const id of CANDIDATS) {
        const entree = ENTREES_PAR_ID.get(id);
        const autorise =
          entree !== undefined &&
          entree.disponible &&
          (entree.permission === null || permissions.has(entree.permission));
        expect(hrefs.some((href) => href === cheminAdmin(entree?.route ?? ""))).toBe(autorise);
      }

      if (permissions.size === 0) {
        expect(hrefs).toEqual([]);
      }
      unmount();
    }
  });

  it("éclaire l'onglet du module où l'opérateur se trouve", () => {
    afficher("ADMIN", "/admin/leads");

    expect(screen.getByRole("link", { name: "Leads" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Tableau de bord" })).not.toHaveAttribute(
      "aria-current"
    );
  });

  it("confie le reste de la navigation au bouton Plus", async () => {
    const utilisateur = userEvent.setup();
    const onOuvrirPlus = vi.fn();
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <BarreOnglets role="ADMIN" onOuvrirPlus={onOuvrirPlus} />
      </MemoryRouter>
    );

    await utilisateur.click(screen.getByRole("button", { name: "Plus" }));
    expect(onOuvrirPlus).toHaveBeenCalledTimes(1);
  });
});

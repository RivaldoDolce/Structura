import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { CHEMIN_ADMIN } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";
import { EcranCategories, EcranCategoriesRacine } from "../ecran-categories";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";

/**
 * L'arbre des catégories : lecture gardée par categories.read, indentation
 * fidèle à la profondeur, aucune action impossible offerte, déplacement
 * vérifié sur le dépôt réel — un échange d'ordres entre voisines, jamais un
 * réordonnancement optimiste.
 */
const SECTION_INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const SECTION_IMMOBILIER = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03";

const CHEMIN_ECRAN = `${CHEMIN_ADMIN}/structure/sections/:sectionId/categories`;

function afficher(
  role: RoleKey = "ADMIN",
  sectionId: string = SECTION_INGENIERIE,
  depot: AdminRepository = new MockAdminRepository({ role })
) {
  render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter
          initialEntries={[`${CHEMIN_ADMIN}/structure/sections/${sectionId}/categories`]}
        >
          <Routes>
            <Route path={CHEMIN_ECRAN} element={<EcranCategories />} />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
  return depot;
}

/** Ligne d'arbre portant le nom donné, indépendamment de l'indentation. */
async function ligneDe(nom: string): Promise<HTMLElement> {
  const elements = await screen.findAllByRole("listitem");
  const ligne = elements.find((candidate) => candidate.textContent?.includes(nom));
  if (!ligne) {
    throw new Error(`Aucune ligne d'arbre « ${nom} »`);
  }
  return ligne;
}

describe("EcranCategories — lecture", () => {
  it("refuse l'écran sans categories.read, sans appeler le service", async () => {
    const depot = Object.assign(new MockAdminRepository({ role: "CLIENT" }), {
      listCategories: vi.fn(),
    });
    afficher("CLIENT", SECTION_INGENIERIE, depot);

    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeInTheDocument();
    expect(depot.listCategories).not.toHaveBeenCalled();
  });

  it("offre la lecture seule au chef de projet, sans aucune action", async () => {
    afficher("CHEF_DE_PROJET");
    await ligneDe("Gros oeuvre");

    expect(
      screen.queryByRole("button", { name: /nouvelle catégorie/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /publier/i })).not.toBeInTheDocument();
  });

  it("affiche l'arbre : racines, enfants enchaînés, statuts écrits", async () => {
    afficher();
    await ligneDe("Semelles");

    expect(await ligneDe("Gros oeuvre")).toHaveTextContent("Publié");
    expect(await ligneDe("Semelles")).toHaveTextContent("Brouillon");
    const lignes = screen.getAllByRole("listitem").map((l) => l.textContent ?? "");
    expect(lignes[0]).toContain("Gros oeuvre");
    expect(lignes[1]).toContain("Fondations");
    expect(lignes[2]).toContain("Semelles");
    expect(lignes[3]).toContain("Second oeuvre");
  });

  it("propose une sous-catégorie seulement sous une racine ou un enfant", async () => {
    afficher();
    await ligneDe("Semelles");

    expect(
      within(await ligneDe("Gros oeuvre")).getByRole("button", { name: /sous-catégorie/i })
    ).toBeInTheDocument();
    expect(
      within(await ligneDe("Semelles")).queryByRole("button", { name: /sous-catégorie/i })
    ).not.toBeInTheDocument();
  });
});


describe("EcranCategories — mutations", () => {
  it("échange les ordres de deux racines voisines après déplacement", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    const arbre = await ligneDe("Gros oeuvre");
    await utilisateur.click(
      within(arbre).getByRole("button", { name: /descendre « gros oeuvre »/i })
    );

    expect(await screen.findByRole("status")).toHaveTextContent(/déplacée/);
    const lignes = screen.getAllByRole("listitem").map((l) => l.textContent ?? "");
    expect(lignes[0]).toContain("Second oeuvre");
    expect(lignes[1]).toContain("Gros oeuvre");
    expect(lignes[2]).toContain("Fondations");
  });

  it("publie une catégorie brouillon depuis l'arbre", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    await utilisateur.click(
      within(await ligneDe("Second oeuvre")).getByRole("button", { name: "Publier" })
    );

    expect(await screen.findByRole("status")).toHaveTextContent(/publiée/);
    expect(await ligneDe("Second oeuvre")).toHaveTextContent("Publié");
  });

  it("demande confirmation avant de dépublier, et laisse annuler par Échap", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    await utilisateur.click(
      within(await ligneDe("Gros oeuvre")).getByRole("button", { name: "Dépublier" })
    );

    const confirmation = await screen.findByRole("dialog");
    expect(confirmation).toHaveTextContent(/site public/i);
    await utilisateur.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await ligneDe("Gros oeuvre")).toHaveTextContent("Publié");
  });

  it("désactive le déplacement aux deux butées de la fratrie", async () => {
    afficher();
    await ligneDe("Semelles");

    expect(within(await ligneDe("Gros oeuvre")).getByRole("button", { name: /monter/i })).toBeDisabled();
    expect(
      within(await ligneDe("Second oeuvre")).getByRole("button", { name: /descendre/i })
    ).toBeDisabled();
  });

  it("remonte le refus du service sans effacer l'arbre", async () => {
    const utilisateur = userEvent.setup();
    const depot = Object.assign(new MockAdminRepository({ role: "ADMIN" }), {
      moveCategorie: vi
        .fn()
        .mockRejectedValue(
          new ErreurRepository(
            "CONFLICT",
            "Cette catégorie est archivée : elle ne se déplace plus."
          )
        ),
    });
    afficher("ADMIN", SECTION_INGENIERIE, depot);

    await utilisateur.click(
      within(await ligneDe("Gros oeuvre")).getByRole("button", { name: /descendre/i })
    );

    expect(await screen.findByRole("status")).toHaveTextContent(/ne se déplace plus/);
    expect(await ligneDe("Fondations")).toBeInTheDocument();
  });

  it("explique le vide d'une section sans catégories", async () => {
    afficher("ADMIN", SECTION_IMMOBILIER);
    expect(await screen.findByText(/aucune catégorie/i)).toBeInTheDocument();
  });
});

describe("EcranCategoriesRacine — entrée globale", () => {
  it("redirige vers l'arbre de la première section lue", async () => {
    render(
      <FournisseurDepot depot={new MockAdminRepository({ role: "ADMIN" })}>
        <FournisseurSession session={sessionPourRole("ADMIN")}>
          <MemoryRouter initialEntries={[`${CHEMIN_ADMIN}/structure/categories`]}>
            <Routes>
              <Route
                path={`${CHEMIN_ADMIN}/structure/categories`}
                element={<EcranCategoriesRacine />}
              />
              <Route path={CHEMIN_ECRAN} element={<EcranCategories />} />
            </Routes>
          </MemoryRouter>
        </FournisseurSession>
      </FournisseurDepot>
    );

    expect(await ligneDe("Gros oeuvre")).toBeInTheDocument();
  });

  it("propose de créer une section quand aucune n'existe encore", async () => {
    const depot = Object.assign(new MockAdminRepository({ role: "ADMIN" }), {
      listSections: async () => [],
    });
    render(
      <FournisseurDepot depot={depot}>
        <FournisseurSession session={sessionPourRole("ADMIN")}>
          <MemoryRouter initialEntries={[`${CHEMIN_ADMIN}/structure/categories`]}>
            <Routes>
              <Route
                path={`${CHEMIN_ADMIN}/structure/categories`}
                element={<EcranCategoriesRacine />}
              />
            </Routes>
          </MemoryRouter>
        </FournisseurSession>
      </FournisseurDepot>
    );

    expect(await screen.findByText(/aucune section/i)).toBeInTheDocument();
  });
});

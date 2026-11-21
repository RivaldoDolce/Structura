import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { CATEGORIES_DEMO } from "@/fixtures/categories";
import { SECTIONS_DEMO } from "@/fixtures/sections";

import { TableContenus } from "../table-contenus";

import type { CapacitesContenus } from "../capacites";
import type { ReferencesEditoriales } from "@/features/references-editoriales";
import type { ActionsContenus } from "../use-contenus-ecran";
import type { Contenu } from "@/schemas/contenu";

const INGENIERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01";
const EBENISTERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02";
const GROS_OEUVRE = "a1b2c3d4-1111-4aaa-8aaa-111111111111";
const TABLES = "b1b2c3d4-1111-4bbb-8bbb-111111111111";

const CAPACITES: CapacitesContenus = {
  lire: true,
  creer: true,
  modifier: true,
  publier: true,
  archiver: true,
};

function references(): ReferencesEditoriales {
  return {
    sections: [...SECTIONS_DEMO],
    categoriesParSection: new Map(),
    categoriesParId: new Map(CATEGORIES_DEMO.map((categorie) => [categorie.id, categorie])),
    sectionsParId: new Map(SECTIONS_DEMO.map((section) => [section.id, section])),
  };
}

function contenu(partiel: Partial<Contenu> = {}): Contenu {
  return {
    id: "0c1e2d3a-0001-4b5c-8d9e-000000000001",
    sectionId: INGENIERIE,
    categorieId: GROS_OEUVRE,
    type: "ARTICLE",
    slug: "plan-de-ferraillage",
    titre: "Pourquoi un plan de ferraillage",
    extrait: null,
    contenu: null,
    couvertureMediaId: null,
    statut: "PUBLIE",
    publieLe: "2026-09-12T08:00:00.000Z",
    seoTitre: null,
    seoDescription: null,
    creeLe: "2026-09-01T08:00:00.000Z",
    misAJourLe: "2026-09-10T08:00:00.000Z",
    supprimeLe: null,
    ...partiel,
  };
}

const GESTES: ActionsContenus = {
  publier: vi.fn(async () => undefined),
  depublier: vi.fn(async () => undefined),
  archiver: vi.fn(async () => undefined),
};

function afficher(
  contenus: Contenu[],
  options: {
    capacites?: CapacitesContenus;
    colonneActions?: boolean;
    entree?: string;
  } = {}
) {
  render(
    <MemoryRouter initialEntries={[options.entree ?? "/admin/contenus"]}>
      <TableContenus
        contenus={contenus}
        references={references()}
        capacites={options.capacites ?? CAPACITES}
        actions={GESTES}
        colonneActions={options.colonneActions ?? true}
      />
    </MemoryRouter>
  );
}

/**
 * La table est une file de travail : chaque colonne répond à une question que
 * l'opérateur se pose avant d'agir. Ces tests vérifient la projection des
 * noms — jamais recopiés dans le DTO — et la conservation des filtres dans les
 * liens d'édition.
 */
describe("TableContenus", () => {
  it("rend le contenu, son type, son rattachement et son statut", () => {
    afficher([
      contenu(),
      contenu({
        id: "0c1e2d3a-0002-4b5c-8d9e-000000000002",
        sectionId: EBENISTERIE,
        categorieId: TABLES,
        type: "GALERIE",
        titre: "Atelier : du bois brut au meuble fini",
        slug: "atelier-du-bois-au-meuble",
        statut: "BROUILLON",
        publieLe: null,
      }),
    ]);

    expect(screen.getByRole("link", { name: "Pourquoi un plan de ferraillage" })).toBeVisible();
    expect(screen.getByText("/plan-de-ferraillage")).toBeVisible();
    expect(screen.getByText("Article")).toBeVisible();
    expect(screen.getByText("Galerie")).toBeVisible();
    expect(screen.getByText("Ingénierie & construction")).toBeVisible();
    expect(screen.getByText("Gros oeuvre")).toBeVisible();
    expect(screen.getByText("Ébénisterie d'art")).toBeVisible();
    expect(screen.getByText("Tables")).toBeVisible();
    expect(screen.getByText("Publié")).toBeVisible();
    expect(screen.getByText("Brouillon")).toBeVisible();
  });

  it("conserve les filtres de la liste dans le lien d'édition", () => {
    afficher([contenu()], { entree: "/admin/contenus?statut=PUBLIE&section=" + INGENIERIE });

    const lien = screen.getByRole("link", { name: "Pourquoi un plan de ferraillage" });
    expect(lien.getAttribute("href")).toContain("?statut=PUBLIE");
  });

  it("n'offre pas de modification sur un contenu archivé", () => {
    afficher([
      contenu({
        statut: "ARCHIVE",
        publieLe: null,
        supprimeLe: "2026-10-01T08:00:00.000Z",
      }),
    ]);

    expect(
      screen.queryByRole("link", { name: "Pourquoi un plan de ferraillage" })
    ).not.toBeInTheDocument();
    expect(screen.getByText("Archivé")).toBeVisible();
  });

  it("supprime la colonne d'actions quand aucun geste n'est permis", () => {
    afficher([contenu()], {
      capacites: { lire: true, creer: false, modifier: false, publier: false, archiver: false },
      colonneActions: false,
    });

    expect(screen.queryByRole("columnheader", { name: "Actions" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nouveau contenu" })).not.toBeInTheDocument();
  });

  it("n'offre la création qu'au rôle qui y a droit", () => {
    afficher([contenu()], {
      capacites: { ...CAPACITES, creer: false },
    });

    expect(screen.queryByRole("button", { name: "Nouveau contenu" })).not.toBeInTheDocument();
  });

  it("garde une ligne lisible quand la section a disparu", () => {
    afficher([contenu({ sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a09" })]);

    const ligne = screen.getAllByRole("row")[1]!;
    expect(within(ligne).getByText("Section inconnue")).toBeVisible();
  });
});

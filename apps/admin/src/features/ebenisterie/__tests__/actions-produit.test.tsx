import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ActionsProduit } from "../actions-produit";

import type { CapacitesEbenisterie } from "../capacites";
import type { ActionsProduits } from "../use-produits-ecran";
import type { ProduitEbenisterie } from "@/schemas/ebenisterie";

const PRODUIT_BROUILLON: ProduitEbenisterie = {
  id: "00000000-0000-0000-0000-000000000001",
  reference: "EB-BROUILLON-01",
  nom: "Produit brouillon",
  essenceBois: "padouk",
  prixFcfa: 500000,
  longueurCm: 100,
  largeurCm: 50,
  hauteurCm: 40,
  description: null,
  options: [],
  couvertureMediaId: null,
  galerie: [],
  nbVentes: 0,
  statut: "BROUILLON",
  publieLe: null,
  creeLe: "2026-01-01T00:00:00.000Z",
  misAJourLe: "2026-01-02T00:00:00.000Z",
  supprimeLe: null,
};

const PRODUIT_PUBLIE: ProduitEbenisterie = {
  ...PRODUIT_BROUILLON,
  id: "00000000-0000-0000-0000-000000000002",
  reference: "EB-PUBLIE-01",
  nom: "Produit publié",
  statut: "PUBLIE",
  publieLe: "2026-01-03T00:00:00.000Z",
  couvertureMediaId: "c1",
};

function capacites(surliens: Partial<CapacitesEbenisterie> = {}): CapacitesEbenisterie {
  return {
    lire: true,
    creer: false,
    modifier: false,
    publier: false,
    archiver: false,
    lireMedias: false,
    ...surliens,
  };
}

function actions(): ActionsProduits {
  return {
    publier: vi.fn().mockResolvedValue(undefined),
    depublier: vi.fn().mockResolvedValue(undefined),
    archiver: vi.fn().mockResolvedValue(undefined),
  };
}

describe("ActionsProduit", () => {
  it("n'affiche rien pour un produit archivé", () => {
    const { container } = render(
      <ActionsProduit
        produit={{ ...PRODUIT_BROUILLON, statut: "ARCHIVE" }}
        capacites={capacites({ archiver: true })}
        actions={actions()}
      />
    );
    expect(container.textContent).toBe("—");
  });

  it("affiche « Publier » pour un brouillon publiable", () => {
    render(
      <ActionsProduit
        produit={PRODUIT_BROUILLON}
        capacites={capacites({ publier: true })}
        actions={actions()}
      />
    );
    expect(screen.getByRole("button", { name: "Publier" })).toBeInTheDocument();
  });

  it("désactive « Publier » quand le refus de publication s'applique", () => {
    const sansCouverture = {
      ...PRODUIT_BROUILLON,
      couvertureMediaId: null,
    };
    render(
      <ActionsProduit
        produit={sansCouverture}
        capacites={capacites({ publier: true })}
        actions={actions()}
      />
    );
    const bouton = screen.getByRole("button", { name: "Publier" });
    expect(bouton).toBeDisabled();
  });

  it("appelle publier au clic", async () => {
    const publier = vi.fn().mockResolvedValue(undefined);
    const publieble = {
      ...PRODUIT_BROUILLON,
      couvertureMediaId: "c1",
    };
    render(
      <ActionsProduit
        produit={publieble}
        capacites={capacites({ publier: true })}
        actions={{ ...actions(), publier }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Publier" }));
    await waitFor(() => expect(publier).toHaveBeenCalledWith(publieble));
  });

  it("affiche « Dépublier » pour un produit publié", () => {
    render(
      <ActionsProduit
        produit={PRODUIT_PUBLIE}
        capacites={capacites({ publier: true })}
        actions={actions()}
      />
    );
    expect(
      screen.getByRole("button", { name: "Dépublier" })
    ).toBeInTheDocument();
  });

  it("demande confirmation avant de dépublier", async () => {
    const depublier = vi.fn().mockResolvedValue(undefined);
    render(
      <ActionsProduit
        produit={PRODUIT_PUBLIE}
        capacites={capacites({ publier: true })}
        actions={{ ...actions(), depublier }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Dépublier" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Confirmer la dépublication/ })
    );
    await waitFor(() => expect(depublier).toHaveBeenCalledWith(PRODUIT_PUBLIE));
  });

  it("affiche « Archiver » pour un produit non archivé", () => {
    render(
      <ActionsProduit
        produit={PRODUIT_BROUILLON}
        capacites={capacites({ archiver: true })}
        actions={actions()}
      />
    );
    expect(screen.getByRole("button", { name: "Archiver" })).toBeInTheDocument();
  });

  it("demande confirmation (danger) avant d'archiver", async () => {
    const archiver = vi.fn().mockResolvedValue(undefined);
    render(
      <ActionsProduit
        produit={PRODUIT_BROUILLON}
        capacites={capacites({ archiver: true })}
        actions={{ ...actions(), archiver }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Archiver" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Confirmer l'archivage/ })
    );
    await waitFor(() => expect(archiver).toHaveBeenCalledWith(PRODUIT_BROUILLON));
  });
});
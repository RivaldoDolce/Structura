import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { COMMANDES_DEMO } from "@/fixtures/commerce";

import { ActionsCommande } from "../actions-commande";
import { capacitesCommerce } from "../capacites";

import type { ActionsCommerce } from "../use-commerce-ecran";
import type { Commande } from "@/schemas/commerce";

function gestes(): ActionsCommerce {
  return {
    marquerPayee: vi.fn(async () => undefined),
    livrer: vi.fn(async () => undefined),
    annuler: vi.fn(async () => undefined),
    reconcilier: vi.fn(async () => undefined),
    declarerEchec: vi.fn(async () => undefined),
    rembourser: vi.fn(async () => undefined),
  };
}

function commande(reference: string): Commande {
  const trouvee = COMMANDES_DEMO.find((candidat) => candidat.reference === reference);
  if (!trouvee) {
    throw new Error(`Commande absente des fixtures : ${reference}`);
  }
  return trouvee;
}

function afficher(reference: string, capacites = capacitesCommerce("ADMIN")) {
  const actions = gestes();
  render(
    <ActionsCommande
      commande={commande(reference)}
      capacites={capacites}
      actions={actions}
    />
  );
  return actions;
}

describe("ActionsCommande", () => {
  it("livre une commande payée après confirmation", async () => {
    const actions = afficher("CMD-2026-001");

    await userEvent.click(screen.getByRole("button", { name: "Livrer" }));
    expect(screen.getByText(/décision est définitive/i)).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer la livraison" })
    );
    expect(actions.livrer).toHaveBeenCalledWith(commande("CMD-2026-001"));
  });

  it("annule une commande non encaissée avec un motif", async () => {
    const actions = afficher("CMD-2026-006");

    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));
    await userEvent.type(
      screen.getByLabelText(/motif de l’annulation/i),
      "Le client renonce avant paiement."
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer l’annulation" })
    );

    expect(actions.annuler).toHaveBeenCalledWith(
      commande("CMD-2026-006"),
      "Le client renonce avant paiement."
    );
  });

  it("ne propose pas de marquer payée une commande partiellement encaissée", () => {
    afficher("CMD-2026-002");

    expect(screen.queryByRole("button", { name: "Marquer payée" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Annuler" })).toBeVisible();
  });

  it("n’offre aucun geste sur une commande terminale", () => {
    afficher("CMD-2026-004");

    expect(screen.getByText("—")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("n’offre rien à un rôle sans droit de gestion", () => {
    afficher(
      "CMD-2026-001",
      { ...capacitesCommerce("ADMIN"), gererCommandes: false }
    );

    expect(screen.getByText("—")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

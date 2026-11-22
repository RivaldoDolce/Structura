import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { COMMANDES_DEMO, PAIEMENTS_DEMO } from "@/fixtures/commerce";

import { ActionsPaiement } from "../actions-paiement";
import { capacitesCommerce } from "../capacites";

import type { ActionsCommerce } from "../use-commerce-ecran";
import type { Commande, Paiement } from "@/schemas/commerce";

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

function paiement(reference: string): Paiement {
  const trouve = PAIEMENTS_DEMO.find(
    (candidat) => candidat.referenceCinetpay === reference
  );
  if (!trouve) {
    throw new Error(`Paiement absent des fixtures : ${reference}`);
  }
  return trouve;
}

function commandeDe(cible: Paiement): Commande {
  const trouvee = COMMANDES_DEMO.find((candidat) => candidat.id === cible.commandeId);
  if (!trouvee) {
    throw new Error(`Commande absente des fixtures : ${cible.commandeId}`);
  }
  return trouvee;
}

function afficher(
  reference: string,
  capacites = capacitesCommerce("ADMIN"),
  paiements: readonly Paiement[] = PAIEMENTS_DEMO
) {
  const cible = paiement(reference);
  const actions = gestes();
  render(
    <ActionsPaiement
      paiement={cible}
      commande={commandeDe(cible)}
      paiements={paiements}
      capacites={capacites}
      actions={actions}
    />
  );
  return actions;
}

describe("ActionsPaiement", () => {
  it("réconcilie un paiement en attente avec un motif", async () => {
    const cible = paiement("CINET-2026-007");
    const actions = afficher("CINET-2026-007");

    await userEvent.click(screen.getByRole("button", { name: "Réconcilier" }));
    await userEvent.type(
      screen.getByLabelText(/référence de la vérification/i),
      "Vérifié sur le tableau CinetPay."
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer la réconciliation" })
    );

    expect(actions.reconcilier).toHaveBeenCalledWith(
      cible,
      "Vérifié sur le tableau CinetPay."
    );
  });

  it("déclare un échec sans confondre avec un remboursement", async () => {
    const cible = paiement("CINET-2026-003");
    const actions = afficher("CINET-2026-003");

    expect(screen.queryByRole("button", { name: "Rembourser" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Échec" }));
    await userEvent.type(
      screen.getByLabelText(/motif de l’échec/i),
      "Rejet définitif du prestataire."
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer l’échec" })
    );

    expect(actions.declarerEchec).toHaveBeenCalledWith(
      cible,
      "Rejet définitif du prestataire."
    );
  });

  it("rembourse un succès d’une commande payée non livrée", async () => {
    const cible = paiement("CINET-2026-001");
    const actions = afficher("CINET-2026-001");

    await userEvent.click(screen.getByRole("button", { name: "Rembourser" }));
    expect(screen.getByText(/opération est définitive/i)).toBeVisible();
    await userEvent.type(
      screen.getByLabelText(/motif du remboursement/i),
      "Remboursement demandé avant livraison."
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer le remboursement" })
    );

    expect(actions.rembourser).toHaveBeenCalledWith(
      cible,
      "Remboursement demandé avant livraison."
    );
  });

  it("ne propose pas de rembourser un paiement d’une commande livrée", () => {
    afficher("CINET-2026-005");

    expect(screen.getByText("—")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("ne propose pas de remboursement sur une commande non payée", () => {
    afficher("CINET-2026-002");

    expect(screen.getByText("—")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("cache les transitions à un rôle sans permission de réconciliation", () => {
    afficher("CINET-2026-007", {
      ...capacitesCommerce("ADMIN"),
      reconcilierPaiements: false,
    });

    expect(screen.getByText("—")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

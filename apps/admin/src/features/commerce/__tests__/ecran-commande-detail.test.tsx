import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { COMMANDES_DEMO } from "@/fixtures/commerce";
import { sessionPourRole } from "@/fixtures/session";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranCommandeDetail } from "../ecran-commande-detail";

/**
 * Le détail d’une commande rassemble la décision, les montants, les preuves et
 * le journal d’audit. Une transition s’y reflète immédiatement, sans quitter
 * l’adresse partageable de la commande.
 */
function afficher(commandeId: string) {
  return render(
    <FournisseurDepot depot={new MockAdminRepository()}>
      <FournisseurSession session={sessionPourRole("ADMIN")}>
        <MemoryRouter initialEntries={[`/admin/commandes/${commandeId}`]}>
          <Routes>
            <Route
              path="/admin/commandes/:commandeId"
              element={<EcranCommandeDetail />}
            />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

describe("EcranCommandeDetail", () => {
  it("affiche la commande, ses paiements et son audit", async () => {
    afficher(COMMANDES_DEMO[0]!.id);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Commande CMD-2026-001",
      })
    ).toBeVisible();
    expect(screen.getByText("CINET-2026-001")).toBeVisible();
    expect(screen.getByText("Journal d’audit")).toBeVisible();
    expect(screen.getByText("Paiement réconcilié")).toBeVisible();
    expect(screen.getByText(/Encaissement confirmé par CinetPay/)).toBeVisible();
  });

  it("rembourse un paiement et fait passer la commande en remboursée", async () => {
    afficher(COMMANDES_DEMO[0]!.id);

    const ligne = (await screen.findByText("CINET-2026-001")).closest("tr")!;
    await userEvent.click(within(ligne).getByRole("button", { name: "Rembourser" }));
    await userEvent.type(
      screen.getByLabelText(/motif du remboursement/i),
      "Remboursement demandé avant livraison."
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer le remboursement" })
    );

    expect((await screen.findAllByText("Remboursée")).length).toBeGreaterThan(0);
    expect(await screen.findByText(/Remboursement demandé avant livraison/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Rembourser" })).not.toBeInTheDocument();
  });

  it("explique une adresse qui ne correspond à aucune commande", async () => {
    afficher("ad1f2b3c-9999-4a5b-8c9d-000000000099");

    expect(
      await screen.findByText("Aucune commande à cette adresse")
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Retour aux commandes" })
    ).toBeEnabled();
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DEVIS_DEMO } from "@/fixtures/devis";

import { ActionsDevis } from "../actions-devis";
import { capacitesDevis } from "../capacites";

import type { ActionsDevis as ActionsDevisType } from "../use-devis-ecran";
import type { Devis } from "@/schemas/devis";

/**
 * Une ligne de devis n'offre que les transitions autorisées. Les décisions
 * qui closent le devis se confirment ; qualifier et démarrer s'exécutent
 * directement, la ligne montrant déjà de quelle proposition il s'agit.
 */
function actions(): ActionsDevisType {
  return {
    qualifier: vi.fn(async () => undefined),
    remettreEnRecu: vi.fn(async () => undefined),
    commencer: vi.fn(async () => undefined),
    accepter: vi.fn(async () => undefined),
    refuser: vi.fn(async () => undefined),
    expirer: vi.fn(async () => undefined),
  };
}

function afficher(devis: Devis = DEVIS_DEMO[0]!, gestes = actions()) {
  render(
    <ActionsDevis devis={devis} capacites={capacitesDevis("ADMIN")} actions={gestes} />
  );

  return gestes;
}

describe("ActionsDevis", () => {
  it("qualifie un devis reçu, sans confirmation", async () => {
    const gestes = afficher(DEVIS_DEMO[0]!);

    await userEvent.click(screen.getByRole("button", { name: "Qualifier" }));

    expect(gestes.qualifier).toHaveBeenCalledWith(DEVIS_DEMO[0]);
  });

  it("démarre un devis qualifié et permet de le remettre en reçu", async () => {
    const devis = DEVIS_DEMO[1]!;
    const gestes = afficher(devis);

    expect(screen.getByRole("button", { name: "Reçu" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Démarrer" }));
    expect(gestes.commencer).toHaveBeenCalledWith(devis);
  });

  it("confirme l'acceptation en rappelant le montant", async () => {
    const devis = DEVIS_DEMO[3]!;
    const gestes = afficher(devis);

    await userEvent.click(screen.getByRole("button", { name: "Accepter" }));
    expect(screen.getByText(/décision est définitive/)).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer l'acceptation" })
    );
    expect(gestes.accepter).toHaveBeenCalledWith(devis);
  });

  it("confirme le refus en expliquant la clôture", async () => {
    const devis = DEVIS_DEMO[0]!;
    const gestes = afficher(devis);

    await userEvent.click(screen.getByRole("button", { name: "Refuser" }));
    expect(screen.getByText(/ne pourra plus être modifié/)).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Confirmer le refus" }));
    expect(gestes.refuser).toHaveBeenCalledWith(devis);
  });

  it("propose d'expirer un devis dont l'échéance est passée", async () => {
    const devis: Devis = {
      ...DEVIS_DEMO[3]!,
      statut: "EN_COURS",
      expiration: "2020-01-01",
    };
    const gestes = afficher(devis);

    await userEvent.click(screen.getByRole("button", { name: "Expiré" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer l'expiration" })
    );
    expect(gestes.expirer).toHaveBeenCalledWith(devis);
  });

  it("n'offre aucun geste sur un devis clos", () => {
    afficher(DEVIS_DEMO[4]!);

    expect(screen.getByText("—")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("n'offre rien à un chef de projet", () => {
    render(
      <ActionsDevis
        devis={DEVIS_DEMO[0]!}
        capacites={capacitesDevis("CHEF_DE_PROJET")}
        actions={actions()}
      />
    );

    expect(screen.getByText("—")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

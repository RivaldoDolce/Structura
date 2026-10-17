import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FournisseurDepot, useDepot } from "../depot-admin";
import type { AdminRepository } from "@/repositories/admin-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

/**
 * Le dépôt est le seul point d'injection de la couche données. Deux
 * propriétés doivent tenir : un écran branché reçoit bien le dépôt, et un
 * écran orphelin échoue bruyamment plutôt que d'afficher un écran vide.
 */
/** Dépôt factice : seules les méthodes réellement utilisées sont remplacées. */
const depotFactice: AdminRepository = Object.assign(new MockAdminRepository(), {
  getSession: () => Promise.reject(new Error("inutilisé")),
  getDashboard: () => Promise.reject(new Error("inutilisé")),
});

function EcranDepot() {
  const depot = useDepot();
  return <span>{depot === depotFactice ? "dépôt reçu" : "autre dépôt"}</span>;
}

describe("contexte du dépôt", () => {
  it("transmet le dépôt auBranché", () => {
    render(
      <FournisseurDepot depot={depotFactice}>
        <EcranDepot />
      </FournisseurDepot>
    );
    expect(screen.getByText("dépôt reçu")).toBeInTheDocument();
  });

  it("échoue explicitement hors fournisseur plutôt que de rendre un écran creux", () => {
    // Le message d'erreur est lisible par leveloppeur, jamais par un
    // opérateur : il signale un câblage manquant, pas une panne de service.
    expect(() => render(<EcranDepot />)).toThrow(/FournisseurDepot/);
  });
});

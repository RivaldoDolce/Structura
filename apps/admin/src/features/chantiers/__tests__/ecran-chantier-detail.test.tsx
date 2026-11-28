import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { CHANTIERS_DEMO } from "@/fixtures/chantiers";
import { sessionPourRole } from "@/fixtures/session";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranChantierDetail } from "../ecran-chantier-detail";

import type { RoleKey } from "@contracts/roles";

/**
 * Le dossier de chantier réunit la phase, les tâches, le journal et les
 * dépenses. Les tests passent par le dépôt réel : une transition doit laisser
 * sa trace, pas seulement changer une pastille.
 */
function afficher(chantierId: string, role: RoleKey = "ADMIN") {
  return render(
    <FournisseurDepot depot={new MockAdminRepository({ role })}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[`/admin/chantiers/${chantierId}`]}>
          <Routes>
            <Route
              path="/admin/chantiers/:chantierId"
              element={<EcranChantierDetail />}
            />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

describe("EcranChantierDetail", () => {
  it("affiche le dossier, ses tâches, son journal et ses dépenses", async () => {
    afficher(CHANTIERS_DEMO[0]!.id);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Villa R+1 — Biyem-Assi",
      })
    ).toBeVisible();
    expect(screen.getByText("CH-2026-001")).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 2, name: "Tâches" })
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 2, name: "Journal de chantier" })
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { level: 2, name: "Dépenses" })
    ).toBeVisible();
    expect(screen.getByText("Ciment 50 kg — 200 sacs")).toBeVisible();
  });

  it("avance la phase et inscrit la décision au journal", async () => {
    afficher(CHANTIERS_DEMO[0]!.id);

    await userEvent.click(
      await screen.findByRole("button", { name: "Avancer : Élévation" })
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Confirmer le passage" })
    );

    expect(
      await screen.findByText(/Passage de la phase « FONDATIONS » à « ELEVATION »/)
    ).toBeVisible();
    expect(
      await screen.findByRole("button", { name: "Reculer : Fondations" })
    ).toBeVisible();
  });

  it("crée une tâche puis la démarre sans recharger le dossier", async () => {
    afficher(CHANTIERS_DEMO[0]!.id);
    await screen.findByText("Réception des plans d’exécution");

    await userEvent.click(screen.getByRole("button", { name: "Nouvelle tâche" }));
    await userEvent.type(
      screen.getByLabelText(/titre/i),
      "Contrôle des réseaux enterrés"
    );
    await userEvent.click(screen.getByRole("button", { name: "Créer la tâche" }));

    const ligne = (
      await screen.findByText("Contrôle des réseaux enterrés")
    ).closest("tr")!;
    expect(within(ligne).getByText("À faire")).toBeVisible();

    await userEvent.click(within(ligne).getByRole("button", { name: "Démarrer" }));

    expect(await within(ligne).findByText("En cours")).toBeVisible();
    expect(
      within(ligne).queryByRole("button", { name: "Démarrer" })
    ).not.toBeInTheDocument();
  });

  it("ajoute une entrée de journal signée par la session", async () => {
    afficher(CHANTIERS_DEMO[0]!.id);
    await screen.findByText("Attente du fer à béton");

    await userEvent.click(
      screen.getByRole("button", { name: "Ajouter une entrée" })
    );
    await userEvent.type(
      screen.getByLabelText(/titre/i),
      "Visite du bureau de contrôle"
    );
    await userEvent.type(
      screen.getByLabelText(/contenu/i),
      "Ferraillage conforme aux plans d’exécution."
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Publier l’entrée" })
    );

    expect(
      await screen.findByText("Visite du bureau de contrôle")
    ).toBeVisible();
    expect(
      await screen.findByText("Ferraillage conforme aux plans d’exécution.")
    ).toBeVisible();
  });

  it("borne l’avancement à la phase courante", async () => {
    afficher(CHANTIERS_DEMO[0]!.id);
    await screen.findByText("Attente du fer à béton");

    await userEvent.click(
      screen.getByRole("button", { name: "Mettre à jour l’avancement" })
    );
    await userEvent.clear(screen.getByLabelText(/pourcentage/i));
    await userEvent.type(screen.getByLabelText(/pourcentage/i), "99");
    await userEvent.click(screen.getByRole("button", { name: "Mettre à jour" }));

    expect(
      screen.getByText(/l’avancement doit être compris entre 10 et 25 %/)
    ).toBeVisible();

    await userEvent.clear(screen.getByLabelText(/pourcentage/i));
    await userEvent.type(screen.getByLabelText(/pourcentage/i), "22");
    await userEvent.click(screen.getByRole("button", { name: "Mettre à jour" }));

    expect(
      await screen.findByRole("progressbar", {
        name: "Avancement de CH-2026-001",
      })
    ).toHaveAttribute("aria-valuenow", "22");
  });

  it("ajoute une dépense et recalcule le total", async () => {
    afficher(CHANTIERS_DEMO[0]!.id);
    await screen.findByText(/3 lignes — 1.*800.*000 FCFA/);

    await userEvent.click(
      screen.getByRole("button", { name: "Ajouter une dépense" })
    );
    await userEvent.type(screen.getByLabelText(/libellé/i), "Location grue");
    await userEvent.clear(screen.getByLabelText(/montant/i));
    await userEvent.type(screen.getByLabelText(/montant/i), "250000");
    await userEvent.clear(screen.getByLabelText(/date de la dépense/i));
    await userEvent.type(
      screen.getByLabelText(/date de la dépense/i),
      "2026-10-22"
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Enregistrer la dépense" })
    );

    expect(await screen.findByText("Location grue")).toBeVisible();
    expect(await screen.findByText(/4 lignes — 2.*050.*000 FCFA/)).toBeVisible();
  });

  it("donne au chef de projet l’opérationnel sans les dépenses", async () => {
    afficher(CHANTIERS_DEMO[0]!.id, "CHEF_DE_PROJET");

    expect(
      await screen.findByRole("heading", { name: "Villa R+1 — Biyem-Assi" })
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Nouvelle tâche" })).toBeEnabled();
    expect(
      screen.queryByRole("heading", { level: 2, name: "Dépenses" })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Ajouter une dépense" })
    ).not.toBeInTheDocument();
  });

  it("refuse le dossier à un client", async () => {
    afficher(CHANTIERS_DEMO[0]!.id, "CLIENT");

    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeVisible();
  });

  it("explique une adresse qui ne correspond à aucun chantier", async () => {
    afficher("c0a1b2c3-9999-4d5e-8f90-000000000099");

    expect(
      await screen.findByRole("heading", { name: "Page introuvable" })
    ).toBeVisible();
  });
});

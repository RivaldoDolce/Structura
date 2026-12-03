import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { CHANTIERS_DEMO } from "@/fixtures/chantiers";
import { COMMANDES_DEMO } from "@/fixtures/commerce";
import { DEVIS_DEMO } from "@/fixtures/devis";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";
import { cheminAdmin } from "@/navigation/chemins";
import { ErreurRepository } from "@/repositories/erreur-repository";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { SessionAdmin } from "@/schemas/admin";

import { RoutesAdmin } from "../router";

/**
 * Le routeur est la frontière entre l'URL et l'écran. Il porte trois
 * décisions : quel dépôt alimente l'application, ce que fait chaque état de
 * session, et ce que répond une route qui n'existe pas.
 */
function afficher(route: string, depot: AdminRepository = new MockAdminRepository()) {
  return render(
    <FournisseurDepot depot={depot}>
      <MemoryRouter initialEntries={[route]}>
        <RoutesAdmin />
      </MemoryRouter>
    </FournisseurDepot>
  );
}

/**
 * Dépôt dont seule la lecture de la session est pilotée par le test : les
 * autres méthodes restent celles du dépôt réel, pour que le contrat soit
 * toujours satisfait sans avoir à le recopier.
 */
function depotDontSession(lire: () => Promise<SessionAdmin>): AdminRepository {
  return Object.assign(new MockAdminRepository(), { getSession: lire });
}

describe("RoutesAdmin", () => {
  it("ouvre le tableau de bord dans le shell complet", async () => {
    afficher("/admin");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Tableau de bord" })
    ).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Navigation principale" })).toBeInTheDocument();
  });

  it("ne rend aucun écran tant que la session n'est pas connue", () => {
    afficher(
      "/admin",
      depotDontSession(() => new Promise<SessionAdmin>(() => undefined))
    );
    expect(screen.getByRole("status")).toHaveTextContent("Chargement de la session");
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
  });

  it("explique un refus de session plutôt que d'ouvrir un écran vide", async () => {
    afficher(
      "/admin",
      depotDontSession(() => Promise.reject(new ErreurRepository("FORBIDDEN", "403")))
    );
    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("main")).not.toBeInTheDocument();
  });

  it("permet de rejouer la lecture de la session après un échec", async () => {
    const utilisateur = userEvent.setup();
    const lecture = vi
      .fn<() => Promise<SessionAdmin>>()
      .mockRejectedValueOnce(new Error("panne"))
      .mockResolvedValue({
        utilisateur: {
          id: "3f1a2b7c-9d4e-4f60-8a1b-2c3d4e5f6a7b",
          prenom: "Samuel",
          nom: "Talla",
          email: "samuel.talla@structura.cm",
          role: "ADMIN",
          derniereConnexion: "2026-09-28T07:15:00.000Z",
        },
        permissions: ["dashboard.read"],
      });

    afficher("/admin", depotDontSession(lecture));

    await utilisateur.click(await screen.findByRole("button", { name: /réessayer/i }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Tableau de bord" })
    ).toBeInTheDocument();
    expect(lecture).toHaveBeenCalledTimes(2);
  });

  it("n'ouvre pas le tableau de bord à un rôle sans droit de lecture", async () => {
    afficher("/admin", new MockAdminRepository({ role: "CLIENT" }));
    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeInTheDocument();
  });

  it("annonce une route inconnue, au lieu d'un écran vide", async () => {
    afficher(cheminAdmin("/module/futur"));
    expect(await screen.findByRole("heading", { name: /en préparation/i })).toBeInTheDocument();
  });

  it("ouvre l'écran d'un module livré : la route et la table de navigation s'accordent", async () => {
    afficher(cheminAdmin("/structure/sections"));
    expect(await screen.findByRole("heading", { level: 1, name: "Sections" })).toBeInTheDocument();
  });

  it("ouvre le moteur de contenus depuis sa route", async () => {
    afficher(cheminAdmin("/contenus"));
    expect(await screen.findByRole("heading", { level: 1, name: "Contenus" })).toBeInTheDocument();
  });

  it("ouvre la création de contenu depuis sa route", async () => {
    afficher(cheminAdmin("/contenus/nouvelle"));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Nouveau contenu" })
    ).toBeInTheDocument();
  });

  it("ouvre l'édition d'un contenu depuis sa route", async () => {
    afficher(cheminAdmin("/contenus/0c1e2d3a-0004-4b5c-8d9e-000000000004"));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Modifier le contenu" })
    ).toBeInTheDocument();
  });

  it("ouvre l'annuaire des utilisateurs depuis sa route", async () => {
    afficher(cheminAdmin("/systeme/utilisateurs"));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Utilisateurs" })
    ).toBeInTheDocument();
  });

  it("ouvre la fiche d'un utilisateur depuis sa route", async () => {
    afficher(
      cheminAdmin("/systeme/utilisateurs/b1c2d3e4-5555-4a5b-8c9d-000000000005")
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Sylvia Ewane" })
    ).toBeInTheDocument();
  });

  it("ouvre le journal d'activité depuis sa route", async () => {
    afficher(cheminAdmin("/systeme/activite"));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Activité" })
    ).toBeInTheDocument();
  });

  it("ouvre les paramètres depuis leur route", async () => {
    afficher(cheminAdmin("/systeme/parametres"));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Paramètres" })
    ).toBeInTheDocument();
  });

  it("ouvre la liste des devis depuis sa route", async () => {
    afficher(cheminAdmin("/devis"));
    expect(await screen.findByRole("heading", { level: 1, name: "Devis" })).toBeInTheDocument();
  });

  it("ouvre la création d'un devis depuis sa route", async () => {
    afficher(cheminAdmin("/devis/nouveau"));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Nouveau devis" })
    ).toBeInTheDocument();
  });

  it("ouvre l'édition d'un devis ouvert depuis sa route", async () => {
    afficher(cheminAdmin(`/devis/${DEVIS_DEMO[0]!.id}`));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Modifier le devis" })
    ).toBeInTheDocument();
  });

  it("ouvre la liste des commandes depuis sa route", async () => {
    afficher(cheminAdmin("/commandes"));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Commandes" })
    ).toBeInTheDocument();
  });

  it("ouvre le détail d'une commande depuis sa route", async () => {
    afficher(cheminAdmin(`/commandes/${COMMANDES_DEMO[0]!.id}`));
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Commande CMD-2026-001",
      })
    ).toBeInTheDocument();
  });

  it("ouvre le registre des paiements depuis sa route", async () => {
    afficher(cheminAdmin("/paiements"));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Paiements" })
    ).toBeInTheDocument();
  });

  it("ouvre la supervision des chantiers depuis sa route", async () => {
    afficher(cheminAdmin("/chantiers"));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Chantiers" })
    ).toBeInTheDocument();
  });

  it("ouvre le dossier d'un chantier depuis sa route", async () => {
    afficher(cheminAdmin(`/chantiers/${CHANTIERS_DEMO[0]!.id}`));
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Villa R+1 — Biyem-Assi",
      })
    ).toBeInTheDocument();
  });

  it("renvoie une route inconnue vers le tableau de bord, et le propose", async () => {
    const utilisateur = userEvent.setup();
    afficher("/une/page/inconnue");

    expect(await screen.findByRole("heading", { name: "Page introuvable" })).toBeInTheDocument();

    await utilisateur.click(screen.getByRole("button", { name: /retour/i }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Tableau de bord" })
    ).toBeInTheDocument();
  });

  it("ne sert le back-office que sous son préfixe", async () => {
    afficher("/");
    expect(await screen.findByRole("heading", { name: "Page introuvable" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Navigation principale" })).toBeNull();
  });
});

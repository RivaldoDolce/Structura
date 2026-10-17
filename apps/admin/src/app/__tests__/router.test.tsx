import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";
import { NAVIGATION } from "@/navigation/table-navigation";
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
          prenom: "Aïssa",
          nom: "Mballa",
          email: "aissa.mballa@structura.cm",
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

  it("annonce un module prévu mais non livré, au lieu d'un écran vide", async () => {
    const cible = NAVIGATION.flatMap((groupe) => groupe.entrees).find(
      (entree) => !entree.disponible
    );
    expect(cible, "aucun module non livré à vérifier").toBeDefined();

    afficher(cheminAdmin(cible!.route));
    expect(await screen.findByRole("heading", { name: /en préparation/i })).toBeInTheDocument();
  });

  it("ouvre l'écran d'un module livré : la route et la table de navigation s'accordent", async () => {
    afficher(cheminAdmin("/structure/sections"));
    expect(await screen.findByRole("heading", { level: 1, name: "Sections" })).toBeInTheDocument();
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

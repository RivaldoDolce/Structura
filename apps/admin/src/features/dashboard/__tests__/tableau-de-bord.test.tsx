import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { TABLEAU_DE_BORD } from "@/fixtures/tableau-de-bord";
import type { AdminRepository } from "@/repositories/admin-repository";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";
import type { TableauDeBord } from "@/schemas/admin";

import { EcranTableauDeBord } from "../tableau-de-bord";

/**
 * Le tableau de bord est l'écran d'entrée : il doit répondre à « qu'est-ce
 * qui m'attend maintenant ? » en moins d'un regard, et rester lisible quand
 * il n'a rien à montrer. Le dépôt est injecté — l'écran ne sait pas d'où
 * viennent les données, seul le test le sait.
 */
function afficher(depot: AdminRepository = new MockAdminRepository({ role: "ADMIN" })) {
  return render(
    <FournisseurDepot depot={depot}>
      <MemoryRouter initialEntries={["/admin"]}>
        <EcranTableauDeBord />
      </MemoryRouter>
    </FournisseurDepot>
  );
}

/** Dépôt dont seule la lecture du tableau de bord est pilotée par le test. */
function depotDontDashboard(lire: () => Promise<TableauDeBord>): AdminRepository {
  return {
    getSession: () => new MockAdminRepository().getSession(),
    getDashboard: lire,
  };
}

const VIDE: TableauDeBord = {
  compteurs: { leadsNouveaux: 0, devisATraiter: 0, commandesEnAttente: 0, contenusBrouillons: 0 },
  aTraiter: [],
  sectionsModifiees: [],
  publicationsRecentes: [],
  alertes: [],
  activite: [],
};

describe("EcranTableauDeBord", () => {
  it("annonce le titre de l'écran une seule fois", async () => {
    afficher();
    await screen.findByRole("heading", { level: 1, name: "Tableau de bord" });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("n'affiche aucun chiffre avant la réponse : pas de zéro fictif", () => {
    afficher();
    expect(screen.getByRole("status")).toHaveTextContent("Chargement du tableau de bord");
    expect(screen.queryByText("Leads nouveaux")).not.toBeInTheDocument();
  });

  it("montre les quatre compteurs métier, alignés en chiffres tabulaires", async () => {
    afficher();
    await screen.findByText("Leads nouveaux");

    const compteurs = screen.getByRole("region", { name: "Compteurs" });
    for (const libelle of [
      "Leads nouveaux",
      "Devis à traiter",
      "Commandes en attente",
      "Contenus brouillons",
    ]) {
      expect(within(compteurs).getByText(libelle)).toBeInTheDocument();
    }

    // La valeur du dépôt, formatée à la française : « 7 », et non « 7.0 ».
    expect(
      within(compteurs).getByText(String(TABLEAU_DE_BORD.compteurs.leadsNouveaux))
    ).toBeInTheDocument();
  });

  it("classe la file d'attente par priorité décroissante", async () => {
    afficher();
    await screen.findByText("Leads nouveaux");

    const liste = screen.getByRole("list", { name: "Actions à traiter" });
    const entrees = within(liste).getAllByRole("listitem");
    expect(entrees.length).toBeGreaterThan(1);
    // La première entrée est celle de priorité haute, annoncée à l'opérateur.
    expect(entrees[0]).toHaveTextContent("Priorité haute");
  });

  it("donne à chaque bloc une liste nommée, lisible sans le titre du panneau", async () => {
    afficher();
    await screen.findByText("Leads nouveaux");

    for (const nom of [
      "Actions à traiter",
      "Publications récentes",
      "Sections modifiées",
      "Activité",
    ]) {
      expect(screen.getByRole("list", { name: nom })).toBeInTheDocument();
    }
  });

  it("horodate l'activité en clair plutôt qu'en code de date", async () => {
    afficher();
    await screen.findByText("Leads nouveaux");

    const activite = screen.getByRole("list", { name: "Activité" });
    const premiere = within(activite).getAllByRole("listitem")[0];
    // Ni « 2026-09-28T07:15:00Z » ni « Il y a » : une date que l'opérateur lit.
    expect(premiere?.textContent).not.toMatch(/\d{4}-\d{2}-\d{2}T/);
  });

  it("écrit le niveau de chaque alerte, pour qu'il ne dépende pas de la seule couleur", async () => {
    afficher();
    await screen.findByText("Leads nouveaux");

    const alertes = screen.getByRole("list", { name: "Alertes" });
    const entrees = within(alertes).getAllByRole("listitem");
    expect(entrees.length).toBeGreaterThan(0);
    for (const entree of entrees) {
      expect(entree).toHaveTextContent(/Information|Attention|Critique/);
    }
  });

  it("remplace chaque bloc vide par une raison, jamais par un espace nu", async () => {
    afficher(depotDontDashboard(() => Promise.resolve(VIDE)));
    await screen.findByText("Leads nouveaux");

    expect(screen.getByText("Rien à traiter pour l'instant.")).toBeInTheDocument();
    expect(screen.getByText("Aucune publication récente.")).toBeInTheDocument();
  });

  it("propose une relance après un échec, et la relance fonctionne", async () => {
    const utilisateur = userEvent.setup();
    const lecture = vi
      .fn<() => Promise<TableauDeBord>>()
      .mockRejectedValueOnce(new Error("panne réseau"))
      .mockResolvedValue(TABLEAU_DE_BORD);

    afficher(depotDontDashboard(lecture));

    const bouton = await screen.findByRole("button", { name: /réessayer/i });
    await utilisateur.click(bouton);

    await screen.findByText("Leads nouveaux");
    expect(lecture).toHaveBeenCalledTimes(2);
  });

  it("distingue un refus de permission d'une panne", async () => {
    afficher(depotDontDashboard(() => Promise.reject(new ErreurRepository("FORBIDDEN", "403"))));
    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { EVENEMENTS_AUDIT_DEMO } from "@/fixtures/activite";
import { filtrerEvenements } from "@/domaine/activite";
import { FILTRES_ACTIVITE_VIDES } from "@/schemas/activite";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranActivite } from "../ecran-activite";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { FiltresActivite } from "@/schemas/activite";

const REFERENCE = new Date("2026-11-28T12:00:00.000Z");

/**
 * Les compteurs affichés se vérifient contre le journal lui-même, pas contre
 * un nombre recopié dans le test : la fixture de démonstration s'est enrichie
 * de douze semaines de publications, et une assertion littérale aurait vieilli
 * à la première ligne ajoutée.
 */
const TOTAL = EVENEMENTS_AUDIT_DEMO.length;
/** Jours distincts couverts par le journal : une entête de groupe par jour. */
const JOURS = new Set(EVENEMENTS_AUDIT_DEMO.map((evenement) => evenement.creeLe.slice(0, 10))).size;
const annonce = (filtres: Partial<FiltresActivite> = {}) =>
  `${filtrerEvenements(EVENEMENTS_AUDIT_DEMO, { ...FILTRES_ACTIVITE_VIDES, ...filtres }, REFERENCE).length} sur ${TOTAL}`;

function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = "/admin/systeme/activite",
  maintenant?: Date
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <EcranActivite maintenant={maintenant} />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

describe("EcranActivite", () => {
  it("annonce le chargement en gardant le titre", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Chargement du journal d'activité"
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Activité" })
    ).toBeVisible();
  });

  it("liste les entrées par jour et résume le journal", async () => {
    afficher("ADMIN", new MockAdminRepository({ role: "ADMIN" }), undefined, REFERENCE);

    expect(await screen.findByText(annonce())).toBeVisible();
    expect(
      screen.getByText("Rôle de Claude Ndzana : Chef de projet → Admin")
    ).toBeVisible();
    expect(screen.getByText("Journal d'audit")).toBeVisible();

    const jours = screen
      .getAllByRole("heading", { level: 2 })
      .filter((titre) => /^\d{2}\/\d{2}\/\d{4}$/.test(titre.textContent ?? ""));
    expect(jours).toHaveLength(JOURS);
    expect(
      screen.getByRole("heading", { level: 2, name: "28/11/2026" })
    ).toBeVisible();
  });

  it("lit l'action dans l'adresse et compte les résultats", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/systeme/activite?action=ROLE_CHANGE",
      REFERENCE
    );

    expect(await screen.findByText(annonce({ action: "ROLE_CHANGE" }))).toBeVisible();
    expect(
      screen.getByText("Rôle de Claude Ndzana : Chef de projet → Admin")
    ).toBeVisible();
    expect(screen.queryByText("Publication de la section Charpente")).not.toBeInTheDocument();
  });

  it("filtre la période par rapport à l'instant de référence", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/systeme/activite?periode=24H",
      REFERENCE
    );

    expect(await screen.findByText(annonce({ periode: "24H" }))).toBeVisible();
    expect(
      screen.getByText("Paramètres de la plateforme mis à jour")
    ).toBeVisible();
    expect(
      screen.queryByText("Archivage du projet « Villa Bonapriso »")
    ).not.toBeInTheDocument();
  });

  it("cherche dans l'acteur et le résumé", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/systeme/activite?q=Nadine",
      REFERENCE
    );

    expect(await screen.findByText(annonce({ recherche: "Nadine" }))).toBeVisible();
    expect(screen.getAllByText("Nadine Fotso").length).toBeGreaterThan(0);
  });

  it("explique un filtre sans résultat et permet de le lever", async () => {
    const utilisateur = userEvent.setup();
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/systeme/activite?q=introuvable",
      REFERENCE
    );

    expect(
      await screen.findByText("Aucun événement pour ces filtres")
    ).toBeVisible();
    expect(screen.getByText(annonce({ recherche: "introuvable" }))).toBeVisible();

    await utilisateur.click(
      screen.getByRole("button", { name: "Réinitialiser les filtres" })
    );
    expect(await screen.findByText(annonce())).toBeVisible();
  });

  it("ne propose ni modification ni suppression du journal", async () => {
    afficher("ADMIN", new MockAdminRepository({ role: "ADMIN" }), undefined, REFERENCE);

    await screen.findByText(annonce());
    expect(
      screen.queryByRole("button", { name: /modifier|supprimer|exporter/i })
    ).not.toBeInTheDocument();
  });

  it("refuse la lecture à un chef de projet", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
  });
});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { SECTIONS_DEMO } from "@/fixtures/sections";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranSections } from "../ecran-sections";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";
import type { SectionMetier } from "@/schemas/section";

/**
 * L'écran des sections est une file de travail éditoriale : l'opérateur y
 * compare des lignes et agit sans doute. Trois exigences structurent ces
 * tests — la densité reste lisible, aucune action impossible n'est offerte,
 * et aucune action qui retire une page du site public n'est discrète.
 *
 * Les mutations sont vérifiées sur le dépôt réel, pas sur un espion : un test
 * qui n'observe qu'un `toHaveBeenCalled` ne dit rien de ce que l'écran
 * affichera ensuite.
 */
const ingenie = SECTIONS_DEMO[0];
const ebenisterie = SECTIONS_DEMO[1];
const immobilier = SECTIONS_DEMO[2];

function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role })
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={["/admin/structure/sections"]}>
          <EcranSections />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

function depotDontSections(lire: () => Promise<SectionMetier[]>): AdminRepository {
  return Object.assign(new MockAdminRepository(), { listSections: lire });
}

/** Ligne du tableau portant le nom donné — indépendant de l'ordre de tri. */
function ligneDe(table: HTMLElement, nom: string): HTMLElement {
  const ligne = within(table)
    .getAllByRole("row")
    .slice(1)
    .find((candidate) => candidate.textContent?.includes(nom));
  if (!ligne) {
    throw new Error(`Aucune ligne « ${nom} » dans le tableau`);
  }
  return ligne;
}

describe("EcranSections — lecture", () => {
  it("annonce le chargement dans une région unique, et n'affiche aucune ligne", () => {
    afficher();
    expect(screen.getByRole("status")).toHaveTextContent("Chargement des sections");
    expect(screen.queryByRole("row")).not.toBeInTheDocument();
  });

  it("présente les colonnes de la table dense du cahier §15.1, dans cet ordre", async () => {
    afficher();
    const table = await screen.findByRole("table");

    const entetes = within(table)
      .getAllByRole("columnheader")
      .map((cellule) => cellule.textContent);

    expect(entetes).toEqual([
      "Ordre",
      "Section",
      "Statut",
      "Navigation",
      "Catégories",
      "Contenus",
      "Dernière modification",
      "Actions",
    ]);
  });

  it("écrit le statut et l'apparition en navigation, sans compter sur la couleur", async () => {
    afficher();
    const table = await screen.findByRole("table");

    const publiee = ligneDe(table, ingenie.nom);
    expect(publiee).toHaveTextContent("Publié");
    expect(publiee).toHaveTextContent("Oui");

    const brouillon = ligneDe(table, ebenisterie.nom);
    expect(brouillon).toHaveTextContent("Brouillon");
  });

  it("explique une section retirée de la navigation au lieu d'écrire un « non » sec", async () => {
    afficher();
    const table = await screen.findByRole("table");
    expect(ligneDe(table, immobilier.nom)).toHaveTextContent("Non — section inactive");
  });

  it("aligne les compteurs en chiffres tabulaires pour qu'ils se comparent d'un coup d'œil", async () => {
    afficher();
    const table = await screen.findByRole("table");
    const cellule = within(ligneDe(table, ingenie.nom)).getByText(String(ingenie.nbContenus));
    expect(cellule.className).toContain("tabular-nums");
  });

  it("trie par ordre d'affichage", async () => {
    afficher();
    const table = await screen.findByRole("table");
    const lignes = within(table)
      .getAllByRole("row")
      .slice(1)
      .map((ligne) => ligne.textContent ?? "");

    expect(lignes).toHaveLength(SECTIONS_DEMO.length);
    expect(lignes[0]).toContain(ingenie.nom);
    expect(lignes[2]).toContain(immobilier.nom);
  });

  it("explique un écran vide plutôt que d'afficher un tableau nu", async () => {
    afficher(
      "ADMIN",
      depotDontSections(() => Promise.resolve([]))
    );
    expect(
      await screen.findByRole("heading", { name: "Aucune section pour l'instant" })
    ).toBeInTheDocument();
  });

  it("distingue un refus de permission d'une panne", async () => {
    afficher(
      "ADMIN",
      depotDontSections(() => Promise.reject(new ErreurRepository("FORBIDDEN", "403")))
    );
    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeInTheDocument();
  });

  it("recharge la liste après un échec, sans recharger la page", async () => {
    const utilisateur = userEvent.setup();
    let lecture = 0;
    const depot = depotDontSections(() => {
      lecture += 1;
      return lecture === 1
        ? Promise.reject(new ErreurRepository("INTERNAL", "panne"))
        : Promise.resolve(SECTIONS_DEMO.map((section) => ({ ...section })));
    });

    afficher("ADMIN", depot);
    await utilisateur.click(await screen.findByRole("button", { name: /réessayer/i }));

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(lecture).toBe(2);
  });
});

describe("EcranSections — permissions", () => {
  it("n'offre aucune action à un profil en lecture seule, et retire la colonne vide", async () => {
    afficher("CHEF_DE_PROJET");
    const table = await screen.findByRole("table");

    expect(within(table).queryByRole("columnheader", { name: "Actions" })).not.toBeInTheDocument();
    expect(within(table).queryAllByRole("button")).toHaveLength(0);
  });

  it("montre les données à un profil en lecture seule, sans lui fermer l'écran", async () => {
    afficher("CHEF_DE_PROJET");
    const table = await screen.findByRole("table");
    expect(ligneDe(table, ingenie.nom)).toHaveTextContent("Publié");
  });

  it("refuse l'écran à un rôle sans droit de lecture, sans interroger le service", async () => {
    const lecture = vi.fn<() => Promise<SectionMetier[]>>();
    afficher("CLIENT", Object.assign(new MockAdminRepository(), { listSections: lecture }));

    expect(
      await screen.findByRole("heading", { name: "Permission insuffisante" })
    ).toBeInTheDocument();
    expect(lecture).not.toHaveBeenCalled();
  });

  it("offre la publication à un administrateur", async () => {
    afficher("ADMIN");
    const table = await screen.findByRole("table");
    expect(
      within(ligneDe(table, ebenisterie.nom)).getByRole("button", { name: "Publier" })
    ).toBeInTheDocument();
  });
});

describe("EcranSections — publication", () => {
  it("publie la section visée, met la ligne à jour et le dit à l'opérateur", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    const table = await screen.findByRole("table");
    await utilisateur.click(
      within(ligneDe(table, ebenisterie.nom)).getByRole("button", { name: "Publier" })
    );

    expect(await screen.findByRole("status")).toHaveTextContent(
      `Section « ${ebenisterie.nom} » publiée.`
    );
    expect(ligneDe(screen.getByRole("table"), ebenisterie.nom)).toHaveTextContent("Publié");
  });

  it("ne touche pas aux autres lignes : publier une section n'en publie pas deux", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    const table = await screen.findByRole("table");
    await utilisateur.click(
      within(ligneDe(table, ebenisterie.nom)).getByRole("button", { name: "Publier" })
    );
    await screen.findByRole("status");

    const apres = screen.getByRole("table");
    expect(ligneDe(apres, immobilier.nom)).toHaveTextContent("Brouillon");
  });

  it("relaie le refus du service au lieu de faire croire à une réussite", async () => {
    const utilisateur = userEvent.setup();
    const publier = vi
      .fn()
      .mockRejectedValue(new ErreurRepository("CONFLICT", "Cette section est archivée."));
    afficher("ADMIN", Object.assign(new MockAdminRepository(), { publishSection: publier }));

    const table = await screen.findByRole("table");
    await utilisateur.click(
      within(ligneDe(table, ebenisterie.nom)).getByRole("button", { name: "Publier" })
    );

    expect(await screen.findByRole("status")).toHaveTextContent("Cette section est archivée.");
    expect(ligneDe(screen.getByRole("table"), ebenisterie.nom)).toHaveTextContent("Brouillon");
  });
});

describe("EcranSections — actions sensibles", () => {
  it("demande confirmation avant de dépublier, en énonçant la conséquence", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    const table = await screen.findByRole("table");
    const ligne = ligneDe(table, ingenie.nom);
    // Rien n'est parti tant que la confirmation n'a pas été donnée.
    expect(ligne).toHaveTextContent("Publié");
    await utilisateur.click(within(ligne).getByRole("button", { name: "Dépublier" }));

    const confirmation = await screen.findByRole("dialog");
    expect(confirmation).toHaveTextContent("Dépublier « Ingénierie & construction » ?");
    expect(confirmation).toHaveTextContent(/site public/i);

    await utilisateur.click(within(confirmation).getByRole("button", { name: /^confirmer/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/dépubliée/);
    expect(ligneDe(screen.getByRole("table"), ingenie.nom)).toHaveTextContent("Brouillon");
  });

  it("abandonne sans rien envoyer quand l'opérateur renonce", async () => {
    const utilisateur = userEvent.setup();
    const depublier = vi.fn();
    afficher("ADMIN", Object.assign(new MockAdminRepository(), { unpublishSection: depublier }));

    const table = await screen.findByRole("table");
    await utilisateur.click(
      within(ligneDe(table, ingenie.nom)).getByRole("button", { name: "Dépublier" })
    );

    const confirmation = await screen.findByRole("dialog");
    await utilisateur.click(within(confirmation).getByRole("button", { name: "Annuler" }));

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(depublier).not.toHaveBeenCalled();
  });

  it("ferme la confirmation au clavier, comme toute couche modale", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    const table = await screen.findByRole("table");
    await utilisateur.click(
      within(ligneDe(table, ingenie.nom)).getByRole("button", { name: "Dépublier" })
    );
    await screen.findByRole("dialog");

    await utilisateur.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("archive après confirmation et retire les actions d'une section archivée", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    const table = await screen.findByRole("table");
    await utilisateur.click(
      within(ligneDe(table, immobilier.nom)).getByRole("button", { name: "Archiver" })
    );

    const confirmation = await screen.findByRole("dialog");
    expect(confirmation).toHaveTextContent(/reste consultable/i);
    await utilisateur.click(within(confirmation).getByRole("button", { name: /^confirmer/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/archivée/);
    const ligne = ligneDe(screen.getByRole("table"), immobilier.nom);
    expect(ligne).toHaveTextContent("Archivée");
    expect(within(ligne).queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("EcranSections — activation et réordonnancement", () => {
  it("désactive une section et explique la conséquence sur la navigation", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    const table = await screen.findByRole("table");
    await utilisateur.click(
      within(ligneDe(table, ingenie.nom)).getByRole("button", { name: "Désactiver" })
    );

    expect(await screen.findByRole("status")).toHaveTextContent(/désactivée/);
    expect(ligneDe(screen.getByRole("table"), ingenie.nom)).toHaveTextContent(
      "Non — section inactive"
    );
  });

  it("remonte une section et applique le nouvel ordre reçu", async () => {
    const utilisateur = userEvent.setup();
    afficher();

    const table = await screen.findByRole("table");
    await utilisateur.click(
      within(ligneDe(table, immobilier.nom)).getByRole("button", { name: /monter/i })
    );

    expect(await screen.findByRole("status")).toHaveTextContent(/déplacée/);
    const lignes = within(screen.getByRole("table"))
      .getAllByRole("row")
      .slice(1)
      .map((ligne) => ligne.textContent ?? "");

    expect(lignes[1]).toContain(immobilier.nom);
  });

  it("désactive le déplacement en butée de liste", async () => {
    afficher();
    const table = await screen.findByRole("table");

    expect(
      within(ligneDe(table, ingenie.nom)).getByRole("button", { name: /monter/i })
    ).toBeDisabled();
    expect(
      within(ligneDe(table, immobilier.nom)).getByRole("button", { name: /descendre/i })
    ).toBeDisabled();
  });

  it("remonte à l'opérateur le refus d'un ordre refusé par le service", async () => {
    const utilisateur = userEvent.setup();
    const reordonner = vi
      .fn()
      .mockRejectedValue(
        new ErreurRepository(
          "VALIDATION_ERROR",
          "L'ordre reçu ne contient pas toutes les sections."
        )
      );
    afficher("ADMIN", Object.assign(new MockAdminRepository(), { reorderSections: reordonner }));

    const table = await screen.findByRole("table");
    await utilisateur.click(
      within(ligneDe(table, immobilier.nom)).getByRole("button", { name: /monter/i })
    );

    expect(await screen.findByRole("status")).toHaveTextContent(
      "L'ordre reçu ne contient pas toutes les sections."
    );
  });
});

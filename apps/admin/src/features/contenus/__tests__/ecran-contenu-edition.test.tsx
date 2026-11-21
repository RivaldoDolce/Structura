import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranContenuEdition } from "../ecran-contenu-edition";

import type { RoleKey } from "@contracts/roles";
import type { AdminRepository } from "@/repositories/admin-repository";

const BROUILLON = "0c1e2d3a-0004-4b5c-8d9e-000000000004";
const ARCHIVE = "0c1e2d3a-0006-4b5c-8d9e-000000000006";
const EBENISTERIE = "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02";

/** Marqueur de la liste : rend visible la requête conservée au retour. */
function ListeMarqueur() {
  const location = useLocation();
  return <p>{`Liste : ${location.search}`}</p>;
}

function afficher(
  role: RoleKey = "ADMIN",
  depot: AdminRepository = new MockAdminRepository({ role }),
  entree = `/admin/contenus/${BROUILLON}`
) {
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole(role)}>
        <MemoryRouter initialEntries={[entree]}>
          <Routes>
            <Route path="/admin/contenus/:contenuId" element={<EcranContenuEdition />} />
            <Route path="/admin/contenus" element={<ListeMarqueur />} />
          </Routes>
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

/**
 * L'édition part d'une ligne de la liste et doit y revenir. Le type est figé,
 * les filtres sont conservés, et un contenu archivé ne se modifie plus — même
 * par une adresse directe, que la liste n'offre pas.
 */
describe("EcranContenuEdition", () => {
  it("préremplit le contenu demandé et fige le type", async () => {
    afficher();

    const titre = await screen.findByRole("textbox", { name: "Titre" });
    expect(titre).toHaveValue("Le béton armé, expliqué simplement");
    expect(screen.getByRole("combobox", { name: "Type de contenu" })).toBeDisabled();
    expect(screen.getByText("Brouillon")).toBeVisible();
    expect(screen.getByText(/dernière modification le/)).toBeVisible();
  });

  it("enregistre et revient à la liste avec les filtres d'origine", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    afficher("ADMIN", depot, `/admin/contenus/${BROUILLON}?statut=BROUILLON`);

    const titre = await screen.findByRole("textbox", { name: "Titre" });
    await userEvent.clear(titre);
    await userEvent.type(titre, "Le béton armé, expliqué autrement");
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les modifications" }));

    expect(await screen.findByText("Liste : ?statut=BROUILLON")).toBeVisible();

    const contenus = await depot.listContenus();
    expect(contenus.find((contenu) => contenu.id === BROUILLON)?.titre).toBe(
      "Le béton armé, expliqué autrement"
    );
  });

  it("conserve les filtres en annulant", async () => {
    afficher("ADMIN", new MockAdminRepository({ role: "ADMIN" }), `/admin/contenus/${BROUILLON}?q=beton`);

    await screen.findByRole("textbox", { name: "Titre" });
    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(await screen.findByText("Liste : ?q=beton")).toBeVisible();
  });

  it("remonte un conflit d'adresse dans le formulaire, sans perdre la saisie", async () => {
    afficher();

    const adresse = await screen.findByRole("textbox", { name: "Adresse" });
    await userEvent.clear(adresse);
    await userEvent.type(adresse, "tables-sur-mesure");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Section" }), EBENISTERIE);
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les modifications" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "L'adresse « tables-sur-mesure » est déjà utilisée par le contenu « Tables sur mesure en bois massif » dans cette section."
    );
    expect(screen.getByRole("textbox", { name: "Adresse" })).toHaveValue("tables-sur-mesure");
  });

  it("n'édite pas un contenu archivé", async () => {
    afficher("ADMIN", new MockAdminRepository({ role: "ADMIN" }), `/admin/contenus/${ARCHIVE}`);

    expect(await screen.findByText("Contenu archivé")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Titre" })).not.toBeInTheDocument();
  });

  it("signale un identifiant inconnu et propose le retour", async () => {
    afficher(
      "ADMIN",
      new MockAdminRepository({ role: "ADMIN" }),
      "/admin/contenus/00000000-0000-4000-8000-000000000000"
    );

    expect(await screen.findByText("Contenu introuvable")).toBeVisible();

    await userEvent.click(screen.getByRole("button", { name: "Retour aux contenus" }));

    expect(await screen.findByText("Liste :")).toBeVisible();
  });

  it("refuse l'édition à un rôle sans content.update", async () => {
    afficher("CHEF_DE_PROJET");

    expect(await screen.findByText("Permission insuffisante")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Titre" })).not.toBeInTheDocument();
  });
});

import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranChantiers } from "../ecran-chantiers";

/**
 * La liste des chantiers a deux formes, pas une forme qui se plie.
 *
 * Sur téléphone, un tableau de sept colonnes se lit en faisant glisser
 * l'écran : deux lignes ne se comparent plus et la cible utile est grande
 * comme un texte. La carte, elle, tient tout sur un écran et se touche
 * entièrement. Le test vérifie que les deux formes sont rendues — la disparition
 * de l'une d'elles serait une régression sur l'autre bout de la plage.
 */
function afficher() {
  const depot = new MockAdminRepository({ role: "ADMIN" });
  return render(
    <FournisseurDepot depot={depot}>
      <FournisseurSession session={sessionPourRole("ADMIN")}>
        <MemoryRouter initialEntries={["/admin/chantiers"]}>
          <EcranChantiers />
        </MemoryRouter>
      </FournisseurSession>
    </FournisseurDepot>
  );
}

describe("liste mobile des chantiers", () => {
  it("rend une carte par chantier, nommée par sa référence", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    afficher();

    const cartes = await screen.findByRole("list", { name: "Chantiers, présentation mobile" });
    const attendues = (await depot.listChantiers()).length;
    expect(within(cartes).getAllByRole("listitem")).toHaveLength(attendues);

    const premiere = within(cartes).getAllByRole("listitem")[0];
    expect(premiere?.querySelector("button")).toHaveTextContent(/CH-2026-\d{3}/);
  });

  it("garde sur la carte ce qui décide d'un déplacement", async () => {
    const depot = new MockAdminRepository({ role: "ADMIN" });
    afficher();

    const cartes = await screen.findByRole("list", { name: "Chantiers, présentation mobile" });
    const premiere = within(cartes).getAllByRole("listitem")[0] as HTMLElement;
    const chantier = (await depot.listChantiers())[0];

    expect(premiere).toHaveTextContent(chantier!.titre);
    expect(premiere).toHaveTextContent(chantier!.clientNom);
    expect(within(premiere).getByRole("progressbar")).toBeInTheDocument();
    expect(premiere).toHaveTextContent("fin");
  });

  it("conserve le tableau pour la comparaison desktop", async () => {
    afficher();

    expect(await screen.findByRole("table")).toBeInTheDocument();
  });
});

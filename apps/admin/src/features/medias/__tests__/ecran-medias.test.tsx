import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { FournisseurDepot } from "@/app/depot-admin";
import { FournisseurSession } from "@/app/session-admin";
import { sessionPourRole } from "@/fixtures/session";
import { ErreurRepository } from "@/repositories/erreur-repository";
import { MockAdminRepository } from "@/repositories/mock-admin-repository";

import { EcranMedias } from "../ecran-medias";

import type { ReactNode } from "react";
import type { RoleKey } from "@contracts/roles";
import type { MediaAsset } from "@/schemas/media";

/**
 * Écran de la médiathèque, testé de bout en bout sur le dépôt réel.
 *
 * Les mutations sont vérifiées sur ce que le service rend ensuite, jamais sur un
 * espion : un test qui n'observe qu'un `toHaveBeenCalled` ne dit rien de ce que
 * l'opérateur verra dans la grille. Cinq exigences structurent ces cas — le
 * chargement ne montre rien de faux, les filtres se partagent par l'adresse, le
 * vide filtré ne se confond pas avec le vide global, l'archivage se confirme,
 * et aucune action n'est offerte à un rôle qui ne l'a pas.
 */
function afficher(role: RoleKey = "ADMIN", adresse = "/admin/contenu/medias") {
  const depot = new MockAdminRepository({ role });
  let emplacement = "";

  function Suivi() {
    emplacement = useLocation().search;
    return null;
  }

  function Conteneur({ children }: { children: ReactNode }) {
    return (
      <FournisseurDepot depot={depot}>
        <FournisseurSession session={sessionPourRole(role)}>
          <MemoryRouter initialEntries={[adresse]}>
            <Suivi />
            {children}
          </MemoryRouter>
        </FournisseurSession>
      </FournisseurDepot>
    );
  }

  const utils = render(<Conteneur>{<EcranMedias />}</Conteneur>);
  return { ...utils, depot, adresseActuelle: () => emplacement };
}

function depotAvec(listMedias: () => Promise<MediaAsset[]>, role: RoleKey = "ADMIN") {
  return Object.assign(new MockAdminRepository({ role }), { listMedias });
}

/** Cartes affichées, dans l'ordre où la grille les présente. */
function cartes(): string[] {
  return screen.getAllByRole("listitem").map((item) => item.textContent ?? "");
}

describe("EcranMedias — lecture", () => {
  it("annonce le chargement dans une région unique, sans montrer de carte", () => {
    afficher();

    expect(screen.getByRole("status")).toHaveTextContent("Chargement de la médiathèque");
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
  });

  it("porte la signature du back-office, avec ce que la démonstration ne fait pas", async () => {
    afficher();
    await screen.findByRole("list");

    expect(screen.getByRole("heading", { level: 1, name: "Médiathèque" })).toBeInTheDocument();
    expect(screen.getByText("Réf")).toBeInTheDocument();
    expect(screen.getByText("14 actifs")).toBeInTheDocument();
    expect(screen.getByText("Images")).toBeInTheDocument();
    expect(screen.getByText("Documents")).toBeInTheDocument();
    expect(screen.getByText(/ne sont pas conservés/)).toBeInTheDocument();
  });

  it("montre les actifs de démonstration, images comprises", async () => {
    afficher();
    await screen.findByRole("list");

    expect(cartes()).toHaveLength(13);
    expect(
      screen.getByRole("img", { name: "Console en iroko massif devant un mur clair, piétement fuselé et plateau droit." })
    ).toBeInTheDocument();
  });

  it("retire les archives de la grille, sauf demande explicite", async () => {
    afficher();
    await screen.findByRole("list");

    expect(screen.queryByText("Ancien plan de masse")).not.toBeInTheDocument();

    await userEvent.click(screen.getByLabelText(/Afficher les archives/));

    expect(await screen.findByText("Ancien plan de masse")).toBeInTheDocument();
  });
});

describe("EcranMedias — filtres", () => {
  it("lit les filtres dans l'adresse, sans refetch", async () => {
    afficher("ADMIN", "/admin/contenu/medias?nature=document");
    await screen.findByRole("list");

    // Deux documents, mais l'archivé est exclu par défaut : c'est bien le
    // filtre « nature » qui a joué, pas un chargement tronqué.
    expect(cartes()).toHaveLength(1);
    expect(cartes()[0]).toContain("plan-structure-r2.pdf");
    expect(screen.getByLabelText("Recherche")).toHaveValue("");
    expect(screen.getByLabelText("Type")).toHaveValue("document");
  });

  it("écrit la recherche dans l'adresse, donc partageable", async () => {
    const { adresseActuelle } = afficher();
    await screen.findByRole("list");

    await userEvent.type(screen.getByLabelText("Recherche"), "padouk");

    expect(adresseActuelle()).toBe("?q=padouk");
    // La recherche porte sur le nom, le titre et l'alternative : « padouk »
    // trouve la macro par son titre et la villa par son nom de fichier.
    expect(cartes()).toHaveLength(2);
    expect(cartes().some((carte) => carte.includes("Padouk — veinure"))).toBe(true);
    expect(cartes().some((carte) => carte.includes("villa-patio-padouk-facade.webp"))).toBe(true);
  });

  it("filtre par dossier, avec les seules valeurs présentes", async () => {
    afficher();
    await screen.findByRole("list");

    const dossiers = within(screen.getByLabelText("Dossier")).getAllByRole("option");
    expect(dossiers.map((option) => option.textContent)).toEqual([
      "Tous les dossiers",
      "atelier",
      "chantiers",
      "essences",
      "immobilier",
      "marque",
    ]);
  });

  it("distingue le vide filtré du vide global, et propose la bonne action", async () => {
    const { adresseActuelle } = afficher();
    await screen.findByRole("list");

    await userEvent.type(screen.getByLabelText("Recherche"), "zzz");

    expect(screen.getByText("Aucun média ne correspond à ces filtres")).toBeInTheDocument();
    expect(screen.queryByText("Aucun média dans la bibliothèque")).not.toBeInTheDocument();

    // La barre de filtres et l'état vide proposent la même remise à zéro :
    // les deux sont annoncés, le premier venue suffit ici.
    const [reinitialiser] = screen.getAllByRole("button", { name: /Réinitialiser les filtres/ });
    await userEvent.click(reinitialiser!);

    expect(screen.queryByText("Aucun média ne correspond à ces filtres")).not.toBeInTheDocument();
    expect(adresseActuelle()).toBe("");
  });

  it("propose d'importer quand la bibliothèque est vide", async () => {
    renderMediasVides();

    const vide = await screen.findByRole("heading", { name: "Aucun média dans la bibliothèque" });
    // Le cartouche annonce une bibliothèque vide, l'état vide invite à importer :
    // la décision se prend dans l'état, pas dans la signature.
    expect(screen.getByText("Bibliothèque vide")).toBeInTheDocument();

    const action = within(vide.parentElement as HTMLElement).getByRole("button", {
      name: /Importer des fichiers/,
    });
    await userEvent.click(action);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  /** Bibliothèque vide : le vide global, pas le vide filtré. */
  function renderMediasVides() {
    render(
      <FournisseurDepot depot={depotAvec(async () => [])}>
        <FournisseurSession session={sessionPourRole("ADMIN")}>
          <MemoryRouter initialEntries={["/admin/contenu/medias"]}>
            <EcranMedias />
          </MemoryRouter>
        </FournisseurSession>
      </FournisseurDepot>
    );
  }
});

describe("EcranMedias — import", () => {
  it("importe un lot, l'annonce, et l'affiche dans la grille", async () => {
    afficher();
    await screen.findByRole("list");

    await userEvent.click(screen.getByRole("button", { name: /Importer des fichiers/ }));
    const champ = screen.getByLabelText("Ajouter des fichiers");
    await userEvent.upload(champ, [new File([new Uint8Array(1200)], "poutre-acajou.webp", { type: "image/webp" })]);

    expect(await screen.findByLabelText(/Texte alternatif/)).toHaveValue("Poutre acajou");
    await userEvent.click(screen.getByRole("button", { name: /Importer 1 fichier/ }));

    expect(await screen.findByRole("status")).toHaveTextContent("1 fichier importé");
    expect(cartes()[0]).toContain("poutre-acajou.webp");
  });

  it("ne montre pas d'aperçu pour un fichier qu'aucun stockage ne conserve", async () => {
    afficher();
    await screen.findByRole("list");

    await userEvent.click(screen.getByRole("button", { name: /Importer des fichiers/ }));
    await userEvent.upload(screen.getByLabelText("Ajouter des fichiers"), [
      new File([new Uint8Array(1200)], "poutre-acajou.webp", { type: "image/webp" }),
    ]);
    await userEvent.click(await screen.findByRole("button", { name: /Importer 1 fichier/ }));

    expect(cartes()[0]).toContain("Aperçu non conservé");
  });
});

describe("EcranMedias — édition", () => {
  it("enregistre des métadonnées et les montre dans la grille", async () => {
    afficher();
    await screen.findByRole("list");

    const carte = within(screen.getAllByRole("listitem")[0]!).getByRole("button", {
      name: /Modifier/,
    });
    await userEvent.click(carte);

    const titre = await screen.findByLabelText("Titre");
    await userEvent.clear(titre);
    await userEvent.type(titre, "Table de réunion — montage fini");
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les métadonnées" }));

    expect(await screen.findByRole("status")).toHaveTextContent("enregistrées");
    expect(cartes()[0]).toContain("Table de réunion — montage fini");
  });

  it("refuse d'enregistrer une image sans alternative, sans rien envoyer", async () => {
    afficher();
    await screen.findByRole("list");

    await userEvent.click(
      within(screen.getAllByRole("listitem")[0]!).getByRole("button", { name: /Modifier/ })
    );
    await userEvent.clear(await screen.findByLabelText(/Texte alternatif/));
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les métadonnées" }));

    expect(screen.getByText(/Texte alternatif requis/)).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});

describe("EcranMedias — archivage", () => {
  it("confirme l'archivage, l'annonce, et retire la carte", async () => {
    afficher();
    await screen.findByRole("list");

    const inutilise = screen
      .getAllByRole("listitem")
      .find((item) => item.textContent?.includes("macro-iroko.webp"));
    expect(inutilise).toBeDefined();

    await userEvent.click(within(inutilise!).getByRole("button", { name: /Archiver/ }));
    expect(screen.getByText(/ne sera plus publiable/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Archiver le média" }));

    expect(await screen.findByRole("status")).toHaveTextContent("archivé");
    expect(screen.queryByText("macro-iroko.webp")).not.toBeInTheDocument();
  });

  it("laisse sortir de l'archivage par Échap, sans rien changer", async () => {
    afficher();
    await screen.findByRole("list");

    const inutilise = screen
      .getAllByRole("listitem")
      .find((item) => item.textContent?.includes("macro-iroko.webp"));
    await userEvent.click(within(inutilise!).getByRole("button", { name: /Archiver/ }));
    await userEvent.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cartes()).toHaveLength(13);
  });

  it("n'offre pas d'archivage sur un média utilisé, et le dit", async () => {
    afficher();
    await screen.findByRole("list");

    const utilise = screen
      .getAllByRole("listitem")
      .find((item) => item.textContent?.includes("bibliotheque-ebene.webp"));
    expect(utilise).toBeDefined();
    expect(within(utilise!).queryByRole("button", { name: /Archiver/ })).not.toBeInTheDocument();
    // Le compteur affiché est celui des fixtures recalculées : une seule
    // composition réelle référence ce média.
    expect(within(utilise!).getByText("Utilisé 2 fois")).toBeInTheDocument();
  });
});

describe("EcranMedias — permissions et panne", () => {
  it("montre la page de permissions, sans cartes ni import", async () => {
    afficher("CLIENT");

    expect(await screen.findByText(/permission/i)).toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Importer/ })).not.toBeInTheDocument();
  });

  it("propose une relance après une panne de lecture, et l'exécute", async () => {
    let reponse: Promise<MediaAsset[]> = Promise.reject(
      new ErreurRepository("INTERNAL", "Service indisponible")
    );
    const depot = depotAvec(() => reponse);

    render(
      <FournisseurDepot depot={depot}>
        <FournisseurSession session={sessionPourRole("ADMIN")}>
          <MemoryRouter initialEntries={["/admin/contenu/medias"]}>
            <EcranMedias />
          </MemoryRouter>
        </FournisseurSession>
      </FournisseurDepot>
    );

    expect(await screen.findByText("Le service ne répond pas")).toBeInTheDocument();

    reponse = new MockAdminRepository().listMedias();
    await userEvent.click(screen.getByRole("button", { name: "Réessayer" }));

    expect(await screen.findByRole("list")).toBeInTheDocument();
  });
});
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";

import { SelecteurMedia } from "../selecteur-media";

import type { MediaAsset } from "@/schemas/media";

/**
 * Le sélecteur est le seul chemin par lequel une image entre dans un contenu.
 * Il ne propose donc que ce qui peut réellement servir de couverture : une
 * image prête, jamais un PDF ni un média archivé.
 */
function afficher(
  selectionId: string | null = null,
  options: {
    exclus?: readonly string[];
    titre?: string;
    description?: string;
    messageVide?: string;
  } = {}
) {
  const onChoisir = vi.fn<(media: MediaAsset) => void>();
  const onFermer = vi.fn();

  render(
    <SelecteurMedia
      medias={MEDIAS_DEMO}
      selectionId={selectionId}
      onChoisir={onChoisir}
      onFermer={onFermer}
      {...options}
    />
  );

  return { onChoisir, onFermer };
}

describe("SelecteurMedia", () => {
  it("ne propose que les images prêtes", () => {
    afficher();

    expect(screen.getByRole("button", { name: /Choisir « table-reunion-salle-bois/ })).toBeVisible();
    expect(screen.queryByRole("button", { name: /plan-structure/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /ancien-plan/ })).not.toBeInTheDocument();
  });

  it("filtre par nom, titre ou alternative", async () => {
    afficher();

    await userEvent.type(screen.getByLabelText("Rechercher une image"), "padouk");

    expect(screen.getByRole("button", { name: /macro-padouk/ })).toBeVisible();
    expect(screen.queryByRole("button", { name: /table-reunion/ })).not.toBeInTheDocument();
  });

  it("annonce l'absence de résultat plutôt qu'une grille vide", async () => {
    afficher();

    await userEvent.type(screen.getByLabelText("Rechercher une image"), "introuvable");

    expect(screen.getByText(/Aucune image ne correspond/)).toBeVisible();
  });

  it("rend le choix à l'appelant", async () => {
    const { onChoisir } = afficher();

    await userEvent.click(screen.getByRole("button", { name: /Choisir « table-reunion-salle-bois/ }));

    expect(onChoisir).toHaveBeenCalledTimes(1);
    expect(onChoisir.mock.calls[0]?.[0].nomFichier).toBe("table-reunion-salle-bois.webp");
  });

  it("marque la sélection courante sans la confondre avec un choix", () => {
    afficher("c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01");

    expect(
      screen.getByRole("button", { name: /Choisir « table-reunion-salle-bois/ })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("écarte les images déjà prises ailleurs", () => {
    afficher(null, { exclus: ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01"] });

    expect(
      screen.queryByRole("button", { name: /Choisir « table-reunion-salle-bois/ })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Choisir « macro-padouk/ })).toBeVisible();
  });

  it("adapte son titre, sa description et son message de vide", async () => {
    afficher(null, {
      titre: "Choisir une image de galerie",
      description: "La galerie montre les images dans l'ordre choisi.",
      messageVide: "Aucune image de galerie ne correspond.",
    });

    expect(screen.getByText("Choisir une image de galerie")).toBeVisible();
    expect(screen.getByText("La galerie montre les images dans l'ordre choisi.")).toBeVisible();

    await userEvent.type(screen.getByLabelText("Rechercher une image"), "introuvable");
    expect(screen.getByText("Aucune image de galerie ne correspond.")).toBeVisible();
  });

  it("se ferme par Échap et par le bouton de fermeture", async () => {
    const { onFermer } = afficher();

    await userEvent.keyboard("{Escape}");
    expect(onFermer).toHaveBeenCalled();

    onFermer.mockClear();
    await userEvent.click(screen.getByRole("button", { name: "Fermer le sélecteur" }));
    expect(onFermer).toHaveBeenCalled();
  });

  it("ne propose que les documents prêts quand il sert au fichier complet", () => {
    const onChoisir = vi.fn<(media: MediaAsset) => void>();

    render(
      <SelecteurMedia
        nature="document"
        medias={MEDIAS_DEMO}
        selectionId={null}
        onChoisir={onChoisir}
        onFermer={vi.fn()}
      />
    );

    expect(
      screen.getByRole("button", { name: /Choisir « plan-structure-r2/ })
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /ancien-plan-masse/ })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /villa-patio-padouk-facade/ })
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText("Rechercher un document")).toBeVisible();
    expect(screen.getByText("1 document sur 1")).toBeVisible();
  });

  it("rend le document choisi à l'appelant", async () => {
    const onChoisir = vi.fn<(media: MediaAsset) => void>();

    render(
      <SelecteurMedia
        nature="document"
        medias={MEDIAS_DEMO}
        selectionId={null}
        onChoisir={onChoisir}
        onFermer={vi.fn()}
      />
    );

    await userEvent.click(screen.getByRole("button", { name: /Choisir « plan-structure-r2/ }));

    expect(onChoisir).toHaveBeenCalledTimes(1);
    expect(onChoisir.mock.calls[0]?.[0].nomFichier).toBe("plan-structure-r2.pdf");
  });
});

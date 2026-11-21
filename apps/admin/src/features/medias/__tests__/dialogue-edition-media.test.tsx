import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DialogueEditionMedia } from "../dialogue-edition-media";

import type { MediaAsset, SaisieEditionMedia } from "@/schemas/media";

/**
 * Dialogue d'édition des métadonnées d'un média.
 *
 * Il ne propose **jamais** de changer le fichier : nom, format, poids et
 * dimensions sont des faits mesurés, pas des champs. Les seules décisions de
 * l'opérateur sont éditoriales — titre, alternative, légende, rangement — plus
 * le point focal, qui est un cadrage et non une donnée du fichier.
 */
function media(overrides: Partial<MediaAsset> = {}): MediaAsset {
  return {
    id: "3f1c2b4a-5d6e-4f70-8a91-b2c3d4e5f601",
    storageKey: "medias/atelier/console-iroko.webp",
    publicUrl: "/demo-medias/console-iroko.webp",
    nomFichier: "console-iroko.webp",
    mimeType: "image/webp",
    tailleOctets: 26_582,
    largeur: 864,
    hauteur: 1152,
    altText: "Console en iroko massif dans l'atelier.",
    titre: "Console iroko",
    legende: null,
    dossier: "atelier",
    pointFocalX: null,
    pointFocalY: null,
    statut: "READY",
    nbUtilisations: 0,
    creeLe: "2026-10-01T09:00:00.000Z",
    misAJourLe: "2026-10-01T09:00:00.000Z",
    supprimeLe: null,
    ...overrides,
  };
}

function afficher(actif: MediaAsset, surEnregistrer = vi.fn(), surFermer = vi.fn()) {
  render(
    <DialogueEditionMedia
      media={actif}
      dossiers={["atelier", "essences"]}
      onEnregistrer={surEnregistrer}
      onFermer={surFermer}
    />
  );
  return { surEnregistrer, surFermer };
}

describe("DialogueEditionMedia", () => {
  it("rappelle les faits du fichier sans proposer de les changer", () => {
    afficher(media());

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    // Les faits du fichier tiennent sur une seule ligne : nom, format,
    // dimensions, poids — écrits une fois, jamais répétés en bandeau.
    expect(screen.getByText("console-iroko.webp · WebP · 864 × 1152 · 26 Ko")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Nom du fichier/)).not.toBeInTheDocument();
  });

  it("pré-remplit les métadonnées existantes", () => {
    afficher(media({ legende: "Posée à l'atelier", pointFocalX: 0.5, pointFocalY: 0.35 }));

    expect(screen.getByLabelText("Titre")).toHaveValue("Console iroko");
    expect(screen.getByLabelText(/Texte alternatif/)).toHaveValue(
      "Console en iroko massif dans l'atelier."
    );
    expect(screen.getByLabelText("Légende")).toHaveValue("Posée à l'atelier");
    expect(screen.getByLabelText(/Dossier/)).toHaveValue("atelier");
    expect(screen.getByLabelText(/Point focal horizontal/)).toHaveValue(50);
    expect(screen.getByLabelText(/Point focal vertical/)).toHaveValue(35);
  });

  it("propose les dossiers déjà présents, sans en imposer un", () => {
    afficher(media());

    // Les suggestions vivent dans une `datalist` : le champ reste libre de
    // porter un dossier inédit, la liste n'est pas une refermeture.
    expect(screen.getByLabelText(/Dossier/)).toHaveAttribute("list", "dossiers-suggestions");
    const suggestions = screen.getByTestId("dossiers-suggestions");
    const proposees = Array.from(suggestions.querySelectorAll("option")).map((option) =>
      option.getAttribute("value")
    );
    expect(proposees).toEqual(["atelier", "essences"]);
  });

  it("enregistre les valeurs nettoyées, sans toucher au fichier", async () => {
    const { surEnregistrer } = afficher(media());

    await userEvent.clear(screen.getByLabelText("Titre"));
    await userEvent.type(screen.getByLabelText("Titre"), "  Console iroko — atelier  ");
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les métadonnées" }));

    const [mediaEnvoye, saisie] = surEnregistrer.mock.calls[0] as [
      MediaAsset,
      SaisieEditionMedia,
    ];
    expect(mediaEnvoye.id).toBe(actifId());
    expect(saisie).toEqual({
      titre: "Console iroko — atelier",
      altText: "Console en iroko massif dans l'atelier.",
      legende: null,
      dossier: "atelier",
      pointFocalX: null,
      pointFocalY: null,
    });
  });

  it("refuse d'enregistrer une image sans alternative, et nomme le champ fautif", async () => {
    const { surEnregistrer } = afficher(media());

    await userEvent.clear(screen.getByLabelText(/Texte alternatif/));
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les métadonnées" }));

    expect(screen.getByText(/Texte alternatif requis/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Texte alternatif/)).toHaveAttribute("aria-invalid", "true");
    expect(surEnregistrer).not.toHaveBeenCalled();
  });

  it("n'exige pas d'alternative pour un document", async () => {
    const { surEnregistrer } = afficher(
      media({ mimeType: "application/pdf", largeur: null, hauteur: null, altText: null })
    );

    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les métadonnées" }));

    expect(surEnregistrer).toHaveBeenCalled();
  });

  it("refuse un point focal posé sur un seul axe, et propose de le recentrer", async () => {
    const { surEnregistrer } = afficher(media({ pointFocalX: 0.5, pointFocalY: 0.35 }));

    await userEvent.clear(screen.getByLabelText(/Point focal vertical/));
    await userEvent.click(screen.getByRole("button", { name: "Enregistrer les métadonnées" }));

    expect(screen.getByText(/deux axes/)).toBeInTheDocument();
    expect(surEnregistrer).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: /Recentrer le cadrage/ }));

    expect(screen.getByLabelText(/Point focal horizontal/)).toHaveValue(null);
    expect(screen.getByLabelText(/Point focal vertical/)).toHaveValue(null);
  });

  it("affiche le refus du service sans vider la saisie", async () => {
    const surEnregistrer = vi.fn();
    render(
      <DialogueEditionMedia
        media={media()}
        dossiers={[]}
        erreur="Ce média est archivé : il ne se modifie plus, il se consulte."
        onEnregistrer={surEnregistrer}
        onFermer={vi.fn()}
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent("archivé");
    expect(screen.getByLabelText("Titre")).toHaveValue("Console iroko");
  });

  it("referme sans enregistrer quand l'opérateur renonce", async () => {
    const { surEnregistrer, surFermer } = afficher(media());

    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(surFermer).toHaveBeenCalled();
    expect(surEnregistrer).not.toHaveBeenCalled();
  });
});

/** Identifiant du média de démonstration utilisé par tous ces tests. */
function actifId(): string {
  return media().id;
}
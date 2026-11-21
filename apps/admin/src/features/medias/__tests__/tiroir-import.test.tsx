import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TiroirImport } from "../tiroir-import";

import type { SaisieImportMedia } from "@/schemas/media";

/**
 * Tiroir d'import : la seule porte d'entrée d'un fichier dans la bibliothèque.
 *
 * Cinq exigences, toutes vérifiées ici : le dépôt se fait **aussi** au clavier
 * (le glisser-déposer seul exclutrait une partie des opérateurs), chaque refus
 * nomme le fichier fautif, l'alternative d'une image est obligatoire et
 * pré-remplie, le lot part en un bloc (M1), et rien n'est importé tant qu'une
 * ligne est en défaut.
 */
const MESURE = async () => ({ largeur: 1200, hauteur: 900 });

/**
 * Un fichier dont la taille est réellement celle annoncée : le poids fait
 * partie des mesures que l'écran affiche, il ne peut pas être décoratif.
 */
function fichier(nomFichier: string, mimeType = "image/webp", taille = 26_582): File {
  return new File([new Uint8Array(taille)], nomFichier, { type: mimeType });
}

function afficher(surImport = vi.fn(), surFermer = vi.fn()) {
  render(
    <TiroirImport onImporter={surImport} onFermer={surFermer} lireDimensions={MESURE} />
  );
  return { surImport, surFermer };
}

/** Dépose des fichiers par le champ natif, la voie clavier du tiroir. */
async function deposer(...fichiers: File[]) {
  const champ = screen.getByLabelText("Ajouter des fichiers");
  await userEvent.upload(champ, fichiers);
  return champ;
}

/**
 * Dépôt qui court-circuite le filtre `accept` du champ.
 *
 * `userEvent` respecte `accept` et laisserait passer un `.zip` que le système
 * lui-même refuse ; or un fichier non admis doit être refusé **par le code**,
 * pas seulement par la boîte de dialogue du système.
 */
async function deposerHorsFiltre(...fichiers: File[]) {
  fireEvent.change(screen.getByLabelText("Ajouter des fichiers"), { target: { files: fichiers } });
  await screen.findByText(fichiers[0]!.name);
}

describe("TiroirImport", () => {
  it("s'ouvre sur une couche titrée, décrite, et refermable", () => {
    afficher();

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Importer des fichiers" })).toBeInTheDocument();
    expect(screen.getByText(/Images JPEG, PNG, WebP, AVIF, SVG/)).toBeInTheDocument();
  });

  it("prépare chaque fichier déposé et mesure l'image", async () => {
    afficher();
    await deposer(fichier("console-iroko.webp"));

    expect(screen.getByText("console-iroko.webp")).toBeInTheDocument();
    expect(screen.getByText(/1200 × 900/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Texte alternatif/)).toHaveValue("Console iroko");
  });

  it("n'exige pas d'alternative pour un document, et le dit par son format", async () => {
    afficher();
    await deposer(fichier("devis-bardage.pdf", "application/pdf", 240_000));

    expect(screen.queryByLabelText(/Texte alternatif/)).not.toBeInTheDocument();
    expect(within(screen.getByRole("listitem")).getByText("PDF · 234 Ko")).toBeInTheDocument();
  });

  it("accepte le glisser-déposer, sans rendre cette voie obligatoire", async () => {
    const { surImport } = afficher();
    fireEvent.drop(screen.getByTestId("zone-depot"), {
      dataTransfer: { files: [fichier("console-iroko.webp")] },
    });

    expect(await screen.findByText("console-iroko.webp")).toBeInTheDocument();
    expect(surImport).not.toHaveBeenCalled();
  });

  it("nomme chaque refus et retire la ligne du lot importable", async () => {
    afficher();
    await deposerHorsFiltre(fichier("archive.zip", "application/zip", 1_200));

    expect(screen.getByText(/archive\.zip/)).toBeInTheDocument();
    expect(screen.getByText(/non pris en charge/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Importer 0 fichier/ })).toBeDisabled();
  });

  it("refuse d'importer un lot tant qu'une image n'a pas d'alternative", async () => {
    const { surImport } = afficher();
    await deposer(fichier("console-iroko.webp"));

    const alternatif = screen.getByLabelText(/Texte alternatif/);
    await userEvent.clear(alternatif);

    expect(screen.getByRole("button", { name: /Importer 0 fichier/ })).toBeDisabled();
    expect(screen.getByText(/Texte alternatif requis/)).toBeInTheDocument();
    expect(surImport).not.toHaveBeenCalled();
  });

  it("laisse retirer une ligne fautive, pour sauver le reste du lot", async () => {
    afficher();
    await deposerHorsFiltre(
      fichier("archive.zip", "application/zip", 1_200),
      fichier("console-iroko.webp")
    );

    const lignes = screen.getAllByRole("listitem");
    await userEvent.click(within(lignes[0]!).getByRole("button", { name: "Retirer" }));

    expect(screen.queryByText("archive.zip")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Importer 1 fichier/ })).toBeEnabled();
  });

  it("envoie les saisies dans l'ordre du dépôt, dossier compris", async () => {
    const { surImport } = afficher();
    await deposer(fichier("console-iroko.webp"), fichier("devis-bardage.pdf", "application/pdf", 240_000));

    await userEvent.type(screen.getByLabelText(/Dossier de destination/), "atelier");
    await userEvent.click(screen.getByRole("button", { name: /Importer 2 fichiers/ }));

    const saisies = surImport.mock.calls[0]?.[0] as SaisieImportMedia[];
    expect(saisies).toEqual([
      {
        nomFichier: "console-iroko.webp",
        mimeType: "image/webp",
        tailleOctets: 26_582,
        largeur: 1200,
        hauteur: 900,
        altText: "Console iroko",
        dossier: "atelier",
      },
      {
        nomFichier: "devis-bardage.pdf",
        mimeType: "application/pdf",
        tailleOctets: 240_000,
        largeur: null,
        hauteur: null,
        altText: null,
        dossier: "atelier",
      },
    ]);
  });

  it("signale un dossier mal formé sans effacer le reste de la saisie", async () => {
    afficher();
    await deposer(fichier("console-iroko.webp"));

    await userEvent.type(screen.getByLabelText(/Dossier de destination/), "Atelier");

    expect(screen.getByText(/minuscules/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Importer 0 fichier/ })).toBeDisabled();
  });

  it("referme sans rien importer quand l'opérateur renonce", async () => {
    const { surImport, surFermer } = afficher();
    await deposer(fichier("console-iroko.webp"));

    await userEvent.click(screen.getByRole("button", { name: "Annuler" }));

    expect(surFermer).toHaveBeenCalled();
    expect(surImport).not.toHaveBeenCalled();
  });

  it("annonce l'état du lot au fur et à mesure qu'il se remplit", async () => {
    afficher();
    expect(screen.getByText(/Déposez des fichiers/)).toBeInTheDocument();

    await deposer(fichier("console-iroko.webp"), fichier("devis-bardage.pdf", "application/pdf", 240_000));

    expect(screen.getByText(/2 fichiers prêts/)).toBeInTheDocument();
  });
});
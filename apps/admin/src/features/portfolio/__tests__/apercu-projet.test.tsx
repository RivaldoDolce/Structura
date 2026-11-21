import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";

import { ApercuProjet } from "../apercu-projet";
import { VALEURS_PROJET_VIDES } from "../valeurs-formulaire-projet";

import type { ValeursFormulaireProjet } from "../valeurs-formulaire-projet";
import type { MediaAsset } from "@/schemas/media";

/**
 * L'aperçu montre la carte éditoriale, pas le site public : il ne promet pas un
 * rendu qui n'existe pas encore. Il nomme la couverture manquante et rappelle
 * la règle de publication à côté, pour que le refus ne soit pas une surprise.
 */
const IMAGES = MEDIAS_DEMO.filter((media) => media.mimeType.startsWith("image/"));
const COUVERTURE = IMAGES[0]!;
const GALERIE = IMAGES.slice(1, 6);

const VALEURS: ValeursFormulaireProjet = {
  ...VALEURS_PROJET_VIDES,
  titre: "Villa Bastos",
  slug: "villa-bastos",
  resume: "Villa contemporaine livrée clé en main.",
  localisation: "Yaoundé, Cameroun",
  annee: "2025",
  surface: "340 m²",
};

function afficher(
  valeurs: ValeursFormulaireProjet = VALEURS,
  couverture: MediaAsset | null = COUVERTURE,
  galerie = GALERIE,
  section: { nom: string } | null = { nom: "Immobilier" },
  categorie: { nom: string } | null = { nom: "Villas" }
) {
  render(
    <ApercuProjet
      valeurs={valeurs}
      section={section ?? undefined}
      categorie={categorie ?? undefined}
      couverture={couverture}
      galerie={galerie}
    />
  );
}

describe("ApercuProjet", () => {
  it("montre le titre, le récit et les faits saisis", () => {
    afficher();

    expect(screen.getByText("Aperçu")).toBeVisible();
    expect(screen.getByText("Villa Bastos")).toBeVisible();
    expect(screen.getByText("Villa contemporaine livrée clé en main.")).toBeVisible();
    expect(screen.getByText("Immobilier · Villas · 2025")).toBeVisible();
    expect(screen.getByText("Yaoundé, Cameroun")).toBeVisible();
    expect(screen.getByText("340 m²")).toBeVisible();
  });

  it("montre l'ordre réel de la galerie, sans inventer les images absentes", () => {
    afficher();

    expect(screen.getByText("Galerie : 5 images, dans cet ordre")).toBeVisible();
    expect(screen.getByText("+ 1 autre")).toBeVisible();
    expect(screen.getAllByRole("img")).toHaveLength(5);
    expect(screen.getByText("1")).toBeVisible();
    expect(screen.getByText("4")).toBeVisible();
  });

  it("nomme une couverture absente et rappelle la règle de publication", () => {
    afficher(VALEURS, null, []);

    expect(screen.getByText("Sans couverture")).toBeVisible();
    expect(screen.getByText("Une couverture est requise pour publier ce projet.")).toBeVisible();
    expect(screen.queryByText(/^Galerie :/)).not.toBeInTheDocument();
  });

  it("remplit les absences de placeholders honnêtes", () => {
    afficher(VALEURS_PROJET_VIDES, null, [], null, null);

    expect(screen.getByText("Titre du projet")).toBeVisible();
    expect(screen.getByText("Le résumé de la carte apparaîtra ici.")).toBeVisible();
    expect(screen.getByText("Section à préciser")).toBeVisible();
    expect(screen.getByText("À préciser")).toBeVisible();
  });

  it("dit que le site public n'est pas branché", () => {
    afficher();

    expect(screen.getByText(/Le site public n'est pas branché/)).toBeVisible();
  });
});

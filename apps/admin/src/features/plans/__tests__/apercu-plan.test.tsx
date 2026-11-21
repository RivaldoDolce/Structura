import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MEDIAS_DEMO } from "@/fixtures/medias";

import { ApercuPlan } from "../apercu-plan";
import { valeursDepuisPlan, valeursPlanVierges } from "../valeurs-formulaire-plan";

import type { ValeursFormulairePlan } from "../valeurs-formulaire-plan";
import type { MediaAsset } from "@/schemas/media";
import type { Plan } from "@/schemas/plan";

/**
 * L'aperçu montre la carte telle que la lira un visiteur : couverture, type,
 * prix et faits. Il ne simule pas le rendu du site public — celui-ci n'est pas
 * branché — et nomme chaque absence au lieu de laisser un cadre muet.
 */
const PLAN_COMPLET: Plan = {
  id: "9f1e2d3a-0001-4c5d-8e9f-000000000001",
  reference: "ST-VILLA-R1-PAD",
  titre: "Villa R+1 patio padouk",
  typeBatiment: "villa",
  prixFcfa: 4_500_000,
  superficieM2: 340,
  nbNiveaux: 2,
  nbChambres: 5,
  nbSallesDeBain: 4,
  description: "Villa contemporaine R+1.",
  caracteristiques: ["Patio ventilé"],
  couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07",
  fichierMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d",
  galerie: [],
  nbVentes: 0,
  statut: "BROUILLON",
  publieLe: null,
  creeLe: "2026-10-01T08:00:00.000Z",
  misAJourLe: "2026-10-01T08:00:00.000Z",
  supprimeLe: null,
};

function media(id: string): MediaAsset {
  const trouve = MEDIAS_DEMO.find((candidat) => candidat.id === id);
  if (!trouve) {
    throw new Error(`Média de démonstration absent : ${id}`);
  }
  return trouve;
}

function afficher(
  valeurs: ValeursFormulairePlan,
  couverture: MediaAsset | null,
  galerie: MediaAsset[] = [],
  fichier: MediaAsset | null = null
) {
  render(
    <ApercuPlan
      valeurs={valeurs}
      couverture={couverture}
      galerie={galerie}
      fichier={fichier}
    />
  );
}

describe("ApercuPlan", () => {
  it("nomme les absences d'un brouillon vierge", () => {
    afficher(valeursPlanVierges(), null);

    expect(screen.getByText("Type à préciser")).toBeVisible();
    expect(screen.getByText("Titre du plan")).toBeVisible();
    expect(screen.getByText("Prix à préciser")).toBeVisible();
    expect(screen.getByText("Sans couverture")).toBeVisible();
    expect(screen.getByText("Fichier complet à prévoir")).toBeVisible();
  });

  it("montre la carte d'un plan renseigné", () => {
    afficher(
      valeursDepuisPlan(PLAN_COMPLET),
      media(PLAN_COMPLET.couvertureMediaId!),
      [media("c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02")],
      media(PLAN_COMPLET.fichierMediaId!)
    );

    expect(screen.getByText("Villa")).toBeVisible();
    expect(screen.getByText("Villa R+1 patio padouk")).toBeVisible();
    expect(screen.getByText("ST-VILLA-R1-PAD")).toBeVisible();
    expect(screen.getByText(/4[\s  ]500[\s  ]000 FCFA/)).toBeVisible();
    expect(screen.getByText("340 m²")).toBeVisible();
    expect(screen.getByText("Patio ventilé")).toBeVisible();
    expect(screen.getByText(/Galerie : 1 image/)).toBeVisible();
    expect(screen.getByText("Fichier complet fourni")).toBeVisible();
  });

  it("résume une galerie trop longue sans la dérouler entièrement", () => {
    const galerie = [
      "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02",
      "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c03",
      "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c06",
      "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0b",
      "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0c",
    ].map(media);

    afficher(valeursDepuisPlan(PLAN_COMPLET), media(PLAN_COMPLET.couvertureMediaId!), galerie);

    expect(screen.getByText("Galerie : 5 images, dans cet ordre")).toBeVisible();
    expect(screen.getByText("+ 1 autre")).toBeVisible();
  });

  it("rappelle que le site public n'est pas branché", () => {
    afficher(valeursDepuisPlan(PLAN_COMPLET), null);

    expect(screen.getByText(/Le site public n'est pas branché/)).toBeVisible();
  });
});

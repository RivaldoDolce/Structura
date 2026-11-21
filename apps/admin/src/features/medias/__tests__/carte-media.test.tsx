import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CarteMedia } from "../carte-media";
import { capacitesMedias } from "../capacites";

import type { CapacitesMedias } from "../capacites";
import type { MediaAsset } from "@/schemas/media";

/**
 * Carte d'un actif.
 *
 * Trois exigences : l'image est décrite par son texte alternatif (un lecteur
 * d'écran doit lire la photo, pas « image »), l'état est écrit (archivé, utilisé
 * par combien), et aucune action impossible n'est offerte — archiver un média
 * encore utilisé est refusé par le service, il ne doit donc pas exister à
 * l'écran.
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

const TOUTES: CapacitesMedias = capacitesMedias("SUPER_ADMIN");

function afficher(actif: MediaAsset, capacites: CapacitesMedias = TOUTES) {
  const surModifier = vi.fn();
  const surArchiver = vi.fn();
  render(
    <CarteMedia
      media={actif}
      capacites={capacites}
      onModifier={surModifier}
      onArchiver={surArchiver}
    />
  );
  return { surModifier, surArchiver };
}

describe("CarteMedia", () => {
  it("décrit l'image par son texte alternatif, jamais par « image »", () => {
    afficher(media());

    const image = screen.getByRole("img", { name: "Console en iroko massif dans l'atelier." });
    expect(image).toHaveAttribute("src", "/demo-medias/console-iroko.webp");
  });

  it("écrit le nom, le format, les dimensions et le poids", () => {
    afficher(media());

    expect(screen.getByText("Console iroko")).toBeInTheDocument();
    expect(screen.getByText("console-iroko.webp")).toBeInTheDocument();
    expect(screen.getByText("WebP")).toBeInTheDocument();
    expect(screen.getByText("864 × 1152")).toBeInTheDocument();
    expect(screen.getByText("26 Ko")).toBeInTheDocument();
  });

  it("montre le dossier de rangement", () => {
    afficher(media());
    expect(screen.getByText("atelier")).toBeInTheDocument();
  });

  it("nomme la racine quand le média n'est rangé nulle part", () => {
    afficher(media({ dossier: null }));
    expect(screen.getByText("Racine")).toBeInTheDocument();
  });

  it("présente un document par sa fiche technique, sans aperçu inventé", () => {
    afficher(
      media({
        nomFichier: "plan-structure-r2.pdf",
        mimeType: "application/pdf",
        publicUrl: null,
        largeur: null,
        hauteur: null,
        tailleOctets: 1_248_576,
        altText: null,
        titre: "Plan de structure — révision 2",
      })
    );

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("PDF")).toBeInTheDocument();
    expect(screen.getByText("1,2 Mo")).toBeInTheDocument();
    expect(screen.getByText(/Sans aperçu/)).toBeInTheDocument();
  });

  it("dit qu'un aperçu n'est pas conservé, plutôt que d'afficher un cadre vide", () => {
    afficher(media({ publicUrl: null }));

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText(/Aperçu non conservé/)).toBeInTheDocument();
  });

  it("annonce le nombre d'utilisations, et retire l'action d'archivage", () => {
    afficher(media({ nbUtilisations: 3 }));

    expect(screen.getByText(/Utilisé 3 fois/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Archiver/ })).not.toBeInTheDocument();
  });

  it("propose d'archiver un média inutilisé, en annonçant l'actif nommé", async () => {
    const { surArchiver } = afficher(media());
    await userEvent.click(screen.getByRole("button", { name: /Archiver/ }));

    expect(surArchiver).toHaveBeenCalledWith(expect.objectContaining({ nomFichier: "console-iroko.webp" }));
  });

  it("n'offre aucune action sur un média archivé", () => {
    afficher(media({ statut: "ARCHIVED", supprimeLe: "2026-10-02T09:00:00.000Z" }));

    expect(screen.getByText("Archivé")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("n'offre que les actions permises par le rôle", async () => {
    const { surModifier } = afficher(media(), { ...TOUTES, archiver: false });

    await userEvent.click(screen.getByRole("button", { name: /Modifier/ }));
    expect(surModifier).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /Archiver/ })).not.toBeInTheDocument();
  });

  it("porte le point focal en pourcentage quand il est posé", () => {
    afficher(media({ pointFocalX: 0.5, pointFocalY: 0.35 }));

    expect(screen.getByText("Point focal 50 % × 35 %")).toBeInTheDocument();
  });

  it("reste une carte, pas une page : le contenu tient dans un article étiqueté", () => {
    afficher(media());

    const carte = screen.getByRole("article", { name: "Console iroko" });
    expect(within(carte).getByText("atelier")).toBeInTheDocument();
  });
});
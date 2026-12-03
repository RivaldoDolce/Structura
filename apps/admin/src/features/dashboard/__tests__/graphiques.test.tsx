import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BarresPhases, BarrePipeline, HistogrammePublications } from "../graphiques";

/**
 * Un graphique du tableau de bord doit se lire sans la couleur, sans la
 * souris, et sans deviner l'échelle. Ces trois tests portent donc sur ce que
 * le rendu *dit*, pas sur ce qu'il dessine.
 */

describe("HistogrammePublications", () => {
  const SERIE = [
    { libelle: "07/09", valeur: 2 },
    { libelle: "14/09", valeur: 0 },
    { libelle: "21/09", valeur: 5 },
    { libelle: "28/09", valeur: 3 },
  ];

  it("donne la valeur de chaque semaine à lire en clair", () => {
    render(<HistogrammePublications serie={SERIE} />);

    const graphique = screen.getByRole("list", { name: /Publications par semaine/ });
    expect(graphique).toBeInTheDocument();

    // Chaque semaine garde son nom et son nombre dans son nom accessible : la
    // date n'est pas écrite sous toutes les barres (elles se chevaucheraient),
    // mais elle n'est perdue pour personne.
    expect(within(graphique).getByRole("listitem", { name: "Semaine du 14/09 : 0 publication" }))
      .toBeInTheDocument();
    expect(
      within(graphique).getByRole("listitem", { name: "Semaine du 21/09 : 5 publications" })
    ).toBeInTheDocument();
  });

  it("scale les hauteurs sur la plus haute semaine", () => {
    render(<HistogrammePublications serie={SERIE} />);

    const barres = screen.getAllByTestId("barre-semaine");
    const hauteurs = barres.map((barre) => (barre as HTMLElement).style.height);
    expect(hauteurs).toEqual(["40%", "0%", "100%", "60%"]);
  });

  it("signale la semaine courante sans lui voler le titre", () => {
    render(<HistogrammePublications serie={SERIE} />);
    const barres = screen.getAllByTestId("barre-semaine");
    expect(barres.at(-1)).toHaveAttribute("data-semaine", "courante");
    expect(barres[0]).toHaveAttribute("data-semaine", "ecoulee");
  });

  it("le dit quand il n'y a rien à comparer", () => {
    render(
      <HistogrammePublications
        serie={[
          { libelle: "07/09", valeur: 0 },
          { libelle: "14/09", valeur: 0 },
        ]}
      />
    );

    expect(screen.getByText(/Aucune publication sur les 2 dernières semaines/)).toBeInTheDocument();
  });
});

describe("BarrePipeline", () => {
  const SEGMENTS = [
    { id: "leads", libelle: "Leads", valeur: 40 },
    { id: "devis", libelle: "Devis", valeur: 10 },
    { id: "commandes", libelle: "Commandes", valeur: 5 },
  ];

  it("écrit la valeur de chaque étape à côté du trait", () => {
    render(<BarrePipeline segments={SEGMENTS} />);

    const liste = screen.getByRole("list", { name: "Pipeline commercial" });
    const lignes = within(liste).getAllByRole("listitem");
    expect(lignes).toHaveLength(3);
    expect(lignes[0]).toHaveTextContent("Leads");
    expect(lignes[0]).toHaveTextContent("40");
    expect(lignes[2]).toHaveTextContent("5");
  });

  it("partage la barre proportionnellement à la première étape", () => {
    render(<BarrePipeline segments={SEGMENTS} />);

    const parts = screen.getAllByTestId("part-pipeline");
    expect(parts.map((part) => (part as HTMLElement).style.width)).toEqual([
      "72.73%",
      "18.18%",
      "9.09%",
    ]);
  });

  it("rend une barre vide sans diviser par zéro", () => {
    render(<BarrePipeline segments={[{ id: "leads", libelle: "Leads", valeur: 0 }]} />);
    const parts = screen.getAllByTestId("part-pipeline");
    expect(parts[0]).toHaveStyle({ width: "0%" });
    expect(screen.getByText(/Aucune affaire en cours/)).toBeInTheDocument();
  });
});

describe("BarresPhases", () => {
  it("compare les phases par leur valeur écrite, pas par la longueur seule", () => {
    render(
      <BarresPhases
        segments={[
          { id: "ETUDE", libelle: "Étude", valeur: 1 },
          { id: "ELEVATION", libelle: "Élévation", valeur: 4 },
        ]}
      />
    );

    const liste = screen.getByRole("list", { name: "Chantiers par phase" });
    const lignes = within(liste).getAllByRole("listitem");
    expect(lignes).toHaveLength(2);
    expect(lignes[1]).toHaveTextContent("Élévation");
    expect(lignes[1]).toHaveTextContent("4");
    expect(lignes[1]?.querySelector("[data-longueur]")).toHaveAttribute("data-longueur", "100%");
    expect(lignes[0]?.querySelector("[data-longueur]")).toHaveAttribute("data-longueur", "25%");
  });

  it("n'invente aucune phase quand il n'y a pas de chantier", () => {
    render(<BarresPhases segments={[]} />);
    expect(screen.getByText(/Aucun chantier en cours/)).toBeInTheDocument();
  });
});

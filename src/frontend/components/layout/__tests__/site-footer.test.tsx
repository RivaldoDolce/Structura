import { render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { SectionPublique } from "@/lib/data/types-publics";
import { SiteFooter } from "../site-footer";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...reste
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { children: ReactNode; href: string }) => (
    <a href={href} {...reste}>
      {children}
    </a>
  ),
}));

describe("SiteFooter", () => {
  it("expose la planche de marque, sa baseline et les contacts", () => {
    render(<SiteFooter />);

    expect(
      screen.getByRole("contentinfo", { name: /pied de page structura/i })
    ).toBeInTheDocument();
    // Le verrou est le bloc complet du kit : baseline et ligne d'activités sont
    // portées par son texte alternatif, jamais recopiées en doublon.
    expect(screen.getByRole("img", { name: /penser juste\. bâtir solide\./i })).toHaveAttribute(
      "src",
      "/brand/bloc.svg"
    );
    expect(screen.getByText(/cameroun/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /690 000 000/ })).toHaveAttribute(
      "href",
      expect.stringContaining("tel:")
    );
  });

  it("structure les 4 colonnes de navigation", () => {
    render(<SiteFooter />);

    for (const colonne of ["Services", "Entreprise", "Ressources", "Légal"]) {
      expect(screen.getByRole("heading", { name: colonne })).toBeInTheDocument();
    }
    expect(screen.getByRole("link", { name: /mentions légales/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /cgv/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /confidentialité/i })).toBeInTheDocument();
  });

  it("signe avec l'année courante et une grille responsive", () => {
    const { container } = render(<SiteFooter />);
    const annee = new Date().getFullYear();

    expect(screen.getByText(new RegExp(`© ${annee} STRUCTURA`))).toBeInTheDocument();
    expect(container.querySelector(".grid")).toHaveClass("grid-cols-1", "md:grid-cols-12");
  });

  it("construit la colonne Services depuis les sections publiées", () => {
    const sections: SectionPublique[] = [
      {
        id: "section-ingenierie",
        nom: "Ingénierie structure",
        slug: "ingenierie",
        resume: "Études et suivi.",
        ordre: 1,
        afficherDansNavigation: true,
        publie: true,
      },
      {
        id: "section-immobilier",
        nom: "Immobilier",
        slug: "immobilier",
        resume: "Biens vérifiés.",
        ordre: 2,
        afficherDansNavigation: false,
        publie: false,
      },
    ];

    render(<SiteFooter sections={sections} />);

    expect(screen.getByRole("link", { name: "Ingénierie structure" })).toHaveAttribute(
      "href",
      "/ingenierie"
    );
    expect(screen.queryByRole("link", { name: "Immobilier" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /plans de construction/i })).toHaveAttribute(
      "href",
      "/plans"
    );
  });

  it("laisse le porteur surcharger les coordonnées", () => {
    render(<SiteFooter telephone="+237699999999" email="bonjour@exemple.cm" />);

    expect(screen.getByRole("link", { name: /699 999 999/ })).toHaveAttribute(
      "href",
      "tel:+237699999999"
    );
    expect(screen.getByRole("link", { name: /bonjour@exemple.cm/ })).toHaveAttribute(
      "href",
      "mailto:bonjour@exemple.cm"
    );
  });
});

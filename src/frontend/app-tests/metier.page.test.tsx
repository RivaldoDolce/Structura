import { render, screen, within } from "@testing-library/react";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { essences } from "@/frontend/data/equipe";
import { alternanceRespectee } from "@/frontend/lib/lumieres";
import PageIngenierie from "@/app/(public)/ingenierie/page";
import PageEbenisterie from "@/app/(public)/ebenisterie/page";
import PageImmobilier from "@/app/(public)/immobilier/page";
import PageAPropos from "@/app/(public)/a-propos/page";
import PageContact from "@/app/(public)/contact/page";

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

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));

describe("Pages métier", () => {
  it("présente l'ingénierie : quatre scènes différenciées et CTA devis", () => {
    render(<PageIngenierie />);

    expect(screen.getByRole("heading", { name: /ingénierie structure/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /étude préalable/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /note de calcul/i })).toBeInTheDocument();

    const devis = screen.getAllByRole("link", { name: /demander un devis/i });
    expect(devis.length).toBeGreaterThanOrEqual(1);
    for (const lien of devis) {
      expect(lien).toHaveAttribute("href", "/devis");
    }
  });

  it("présente l'ébénisterie avec les essences du catalogue", () => {
    render(<PageEbenisterie />);

    expect(screen.getByRole("heading", { name: /ébénisterie/i })).toBeInTheDocument();
    for (const essence of essences) {
      expect(screen.getByText(essence.nom)).toBeInTheDocument();
    }
    const ctas = screen.getAllByRole("link", { name: /commander du sur-mesure/i });
    expect(ctas.length).toBeGreaterThanOrEqual(1);
    for (const cta of ctas) {
      expect(cta).toHaveAttribute("href", "/devis");
    }
  });

  it("présente l'immobilier avec ses vérifications et le CTA contact", async () => {
    render(await PageImmobilier());

    expect(screen.getByRole("heading", { name: /immobilier/i })).toBeInTheDocument();
    expect(screen.getByText(/six contrôles avant toute proposition/i)).toBeInTheDocument();

    const contacts = screen.getAllByRole("link", { name: /prendre contact/i });
    expect(contacts.length).toBeGreaterThanOrEqual(1);
    for (const lien of contacts) {
      expect(lien).toHaveAttribute("href", "/contact");
    }
  });
});

describe("Pages institutionnelles", () => {
  it("présente l'équipe sur À propos", () => {
    render(<PageAPropos />);

    expect(screen.getByRole("heading", { name: /à propos/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /chiffres clés/i })).toBeInTheDocument();
  });

  it("expose les matières et savoir-faire locaux sur À propos", () => {
    render(<PageAPropos />);

    const bandeau = screen.getByRole("region", { name: /matières et savoir-faire/i });
    expect(within(bandeau).getAllByRole("img")).toHaveLength(3);
  });

  it("expose le formulaire de contact et les coordonnées", () => {
    render(<PageContact />);

    expect(screen.getByRole("heading", { name: /parlons de votre projet/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/nom/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/téléphone/i)).toBeInTheDocument();
  });

  it("illustre le bloc de coordonnées par le bureau d'accueil", () => {
    render(<PageContact />);

    const coordonnees = screen.getByRole("complementary", { name: /coordonnées/i });
    expect(within(coordonnees).getByRole("img", { name: /maquette/i })).toBeInTheDocument();
  });
});

/**
 * Règle de lumière du plan V2 §2 : sur chaque page métier, aucun acte voisin ne
 * partage sa lumière. Le relevé porte sur les sections (« actes ») réellement
 * rendues — les bandeaux internes d'une méthode ne comptent pas deux fois.
 */
describe("Alternance des lumières", () => {
  const PAGES_METIER = [
    { nom: "ingénierie", Page: PageIngenierie },
    { nom: "ébénisterie", Page: PageEbenisterie },
    { nom: "immobilier", Page: PageImmobilier },
  ];

  it("éclaire et assombrit chaque page en alternance", async () => {
    for (const { nom, Page } of PAGES_METIER) {
      const { container, unmount } = render(await Page());

      const lumieres = [...container.querySelectorAll("[data-composition][data-lumiere]")].map(
        (acte) => acte.getAttribute("data-lumiere") ?? ""
      );

      expect(lumieres.length, `${nom} : actes lumineux`).toBeGreaterThanOrEqual(3);
      expect(alternanceRespectee(lumieres), `${nom} : ${lumieres.join(" → ")}`).toBe(true);
      unmount();
    }
  });
});

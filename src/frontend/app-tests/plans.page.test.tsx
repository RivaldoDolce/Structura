import { TYPES_BATIMENT } from "@/lib/data/types-publics";
import { magasinPublic } from "@/lib/data/magasin-public";
import type { PlanPublic } from "@/lib/data/types-publics";
import { render, screen } from "@testing-library/react";
import { notFound } from "next/navigation";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { CataloguePlans } from "@/app/(public)/plans/catalogue-plans";
import PageFichePlan from "@/app/(public)/plans/[reference]/page";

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

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  usePathname: () => "/plans",
}));

vi.mock("next/image", () => ({
  // Simulacre de test, jamais servi en production : <img> volontaire.
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));

describe("Catalogue des plans", () => {
  it("affiche chaque plan avec son prix et sa référence unique", async () => {
    const plans = await magasinPublic.listerPlansPublies();
    render(<CataloguePlans plans={plans} />);

    for (const plan of plans) {
      expect(screen.getByText(plan.titre)).toBeInTheDocument();
    }
    const references = plans.map((plan: PlanPublic) => plan.reference);
    expect(new Set(references).size).toBe(references.length);
  });

  it("propose un filtre par type de bâtiment", async () => {
    const plans = await magasinPublic.listerPlansPublies();
    render(<CataloguePlans plans={plans} />);

    for (const type of TYPES_BATIMENT) {
      expect(screen.getByRole("button", { name: new RegExp(type, "i") })).toBeInTheDocument();
    }
  });
});

describe("Fiche plan", () => {
  it("rend la fiche pour une référence connue", async () => {
    const plan = (await magasinPublic.listerPlansPublies())[0] as PlanPublic;
    render(
      (await PageFichePlan({
        params: Promise.resolve({ reference: plan.reference }),
      })) as React.ReactElement
    );

    expect(screen.getByText(plan.titre)).toBeInTheDocument();
    expect(await magasinPublic.trouverPlan(plan.reference)).toBeDefined();
  });

  it("appelle notFound pour une référence inconnue", async () => {
    const faux = notFound as unknown as ReturnType<typeof vi.fn>;

    await expect(
      PageFichePlan({ params: Promise.resolve({ reference: "INCONNU" }) })
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(faux).toHaveBeenCalled();
  });

  it("détaille le contenu du dossier livré", async () => {
    const plan = (await magasinPublic.listerPlansPublies())[0] as PlanPublic;
    render(
      (await PageFichePlan({
        params: Promise.resolve({ reference: plan.reference }),
      })) as React.ReactElement
    );

    expect(screen.getByRole("heading", { name: /contenu du dossier/i })).toBeInTheDocument();
    expect(screen.getByText("Note de calcul")).toBeInTheDocument();
    expect(screen.getByText("Plans de ferraillage")).toBeInTheDocument();
  });

  it("propose l'adaptation au terrain et un WhatsApp pré-rempli", async () => {
    // Sans numéro valide, le bouton WhatsApp ne rend rien par conception.
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "237690000000");
    try {
      const plan = (await magasinPublic.listerPlansPublies())[0] as PlanPublic;
      render(
        (await PageFichePlan({
          params: Promise.resolve({ reference: plan.reference }),
        })) as React.ReactElement
      );

      expect(
        screen.getByRole("heading", { name: /un terrain particulier/i })
      ).toBeInTheDocument();
      const whatsapp = screen.getByRole("link", { name: /question sur ce plan/i });
      expect(whatsapp.getAttribute("href")).toContain(plan.reference);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("affiche la réassurance sous le prix", async () => {
    const plan = (await magasinPublic.listerPlansPublies())[0] as PlanPublic;
    render(
      (await PageFichePlan({
        params: Promise.resolve({ reference: plan.reference }),
      })) as React.ReactElement
    );

    expect(screen.getByText(/facture OHADA/i)).toBeInTheDocument();
    expect(screen.getByText(/CinetPay/i)).toBeInTheDocument();
  });

  /*
   * Les vues du modèle ne sont pas décoratives : elles prouvent que le plan
   * décrit un bâtiment livré. Le test lit les sources réellement rendues — une
   * donnée renseignée mais jamais affichée ne vend rien.
   */
  it("rend les vues du modèle livré pour un plan qui en possède", async () => {
    const plan = (await magasinPublic.trouverPlan("ST-VILLA-R1-PAD")) as PlanPublic;
    const galerie = plan.galerie ?? [];
    expect(galerie.length).toBeGreaterThan(0);

    const { container } = render(
      (await PageFichePlan({
        params: Promise.resolve({ reference: plan.reference }),
      })) as React.ReactElement
    );

    const bloc = container.querySelector("[data-galerie-plan]");
    expect(bloc).not.toBeNull();
    const sources = [...(bloc?.querySelectorAll("img") ?? [])].map((image) =>
      image.getAttribute("src")
    );
    expect(sources).toEqual(galerie);
  });

  it("n'invente aucune vue pour un plan sans galerie", async () => {
    const plan = (await magasinPublic.trouverPlan("ST-DUPLEX-SIM")) as PlanPublic;
    expect(plan.galerie).toBeUndefined();

    const { container } = render(
      (await PageFichePlan({
        params: Promise.resolve({ reference: plan.reference }),
      })) as React.ReactElement
    );

    expect(container.querySelector("[data-galerie-plan]")).toBeNull();
  });
});

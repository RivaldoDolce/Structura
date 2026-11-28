import type { Metadata } from "next";
import { Hero } from "@/frontend/components/sections/hero";
import { Portfolio } from "@/frontend/components/sections/portfolio";
import { Services } from "@/frontend/components/sections/services";
import type { ServiceItem } from "@/frontend/components/sections/services";
import { Stats } from "@/frontend/components/sections/stats";
import { BeforeAfter } from "@/frontend/components/signature/before-after";
import { JalonTimeline } from "@/frontend/components/signature/jalon-timeline";
import type { Jalon } from "@/frontend/components/signature/jalon-timeline";
import { WatermarkPreview } from "@/frontend/components/signature/watermark-preview";
import { magasinPublic } from "@/lib/data/magasin-public";

// Galerie interne de validation visuelle : jamais indexée.
export const metadata: Metadata = {
  title: "Démonstration des sections",
  robots: { index: false, follow: false },
};

// Les démos se branchent sur les données réelles : aucun projet fictif ne
// doit construire une fausse preuve, même hors indexation. La démo ne prend
// que les projets publiés, comme la page portfolio qu'elle préfigure.

const EXPERTISES_DEMO: ServiceItem[] = [
  {
    id: "demo-ingenierie",
    number: "01",
    title: "Ingénierie structure",
    description: "Notes de calcul, plans de ferraillage et suivi de chantier.",
    icon: "building",
    deliverables: ["Note de calcul", "Plans de ferraillage", "Réception technique"],
    href: "/ingenierie",
  },
  {
    id: "demo-ebenisterie",
    number: "02",
    title: "Ébénisterie d'art",
    description: "Mobilier sur-mesure en essences locales, finition premium.",
    icon: "hammer",
    deliverables: ["Conception 3D", "Fabrication", "Pose"],
    href: "/ebenisterie",
  },
];

const JALONS_DEMO: Jalon[] = [
  { id: "etude", label: "Étude", date: "2025-01-15", statut: "termine", notes: "Plans validés" },
  { id: "fondations", label: "Fondations", date: "2025-03-02", statut: "en-cours" },
  { id: "elevation", label: "Élévation", date: "2025-06-20", statut: "a-venir" },
];

// Page d'atelier : assemblage réel des sections et primitifs avec des
// visuels existants, pour valider le rendu avant les pages publiques.
export default async function DemoSectionsPage() {
  const projets = await magasinPublic.listerProjetsPortfolioPublies();
  const projetsDemo = projets.slice(0, 3);

  return (
    <>
      <Hero />
      <Stats />
      <Portfolio projects={projetsDemo} />
      <Services services={EXPERTISES_DEMO} />

      <section
        aria-label="Démonstration des primitifs"
        className="max-w-content mx-auto space-y-16 px-4 py-24 md:px-6"
      >
        <JalonTimeline jalons={JALONS_DEMO} />
        <BeforeAfter
          beforeImage="/photos/avant-apres/04-63_mokolo-avant-fissure.png"
          afterImage="/photos/avant-apres/04-64_mokolo-apres-reprise.png"
        />
        <WatermarkPreview
          imageUrl="/photos/immobilier/04-46_villa-bastos-jour.png"
          watermarkText="STRUCTURA DÉMO"
        />
      </section>
    </>
  );
}

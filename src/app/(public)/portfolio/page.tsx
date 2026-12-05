import type { Metadata } from "next";
import { FilAriane } from "@/frontend/components/signature/fil-ariane";
import { Portfolio } from "@/frontend/components/sections/portfolio";
import { magasinPublic } from "@/lib/data/magasin-public";

export const metadata: Metadata = {
  title: "Portfolio — STRUCTURA",
  description: "Villas, immeubles, mobilier et réparations structurelles livrés au Cameroun.",
};

export default async function PagePortfolio() {
  const projetsPublies = await magasinPublic.listerProjetsPortfolioPublies();
  const projets = projetsPublies.map((projet) => ({
    id: projet.id,
    title: projet.title,
    description: projet.description,
    imageUrl: projet.imageUrl,
    location: projet.location,
    year: projet.year,
    surface: projet.surface,
    slug: projet.slug,
  }));
  return (
    <>
      <div className="max-w-content mx-auto px-4 pt-24 md:px-6">
        <FilAriane items={[{ label: "Portfolio" }]} />
      </div>
      <div className="pb-24">
        <Portfolio projects={projets} lumiere="papier" className="pt-10 md:pt-14" />
      </div>
    </>
  );
}

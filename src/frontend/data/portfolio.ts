import type { PortfolioProject } from "@/frontend/components/sections/portfolio";
import { listProjetsPortfolioPublies } from "@/lib/data/magasin-public";

/**
 * Réalisations affichées dans le portfolio et sur l'accueil.
 *
 * Les données proviennent désormais du magasin public (@/lib/data/magasin-public),
 * qui lit les données de l'admin. En Phase 6, ce magasin sera remplacé par des
 * appels API vers `services/api`.
 */

export const PROJETS_PORTFOLIO: PortfolioProject[] =
  listProjetsPortfolioPublies().map((projet) => ({
    id: projet.id,
    title: projet.title,
    description: projet.description,
    imageUrl: projet.imageUrl,
    location: projet.location,
    year: projet.year,
    surface: projet.surface,
    slug: projet.slug,
  }));

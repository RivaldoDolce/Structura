/**
 * Sections de démonstration.
 *
 * Ces trois lignes reproduisent les pages que le site public sert déjà
 * (`/ingenierie`, `/ebenisterie`, `/immobilier`) : elles illustrent la forme
 * que l'API devra renvoyer en Phase 6, et ne sont lues que par
 * `MockAdminRepository`. Les libellés viennent du site ; aucun volume, aucun
 * délai et aucun chiffre d'activité n'est inventé — les compteurs sont des
 * valeurs de démonstration, jamais présentées comme une mesure réelle.
 */
export const SECTIONS_DEMO = [
  {
    id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    code: "INGENIERIE",
    nom: "Ingénierie & construction",
    slug: "ingenierie",
    resume: "Études, structure et suivi de chantier.",
    description:
      "De l'étude préliminaire au ferraillage et à la réception, chaque étape du chantier est instruite et tracée.",
    ordre: 1,
    actif: true,
    publie: true,
    afficherDansNavigation: true,
    nbCategories: 4,
    nbContenus: 6,
    creeLe: "2026-08-14T09:00:00.000Z",
    misAJourLe: "2026-09-28T07:15:00.000Z",
    publieLe: "2026-08-20T10:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    code: "EBENISTERIE",
    nom: "Ébénisterie d'art",
    slug: "ebenisterie",
    resume: "Mobilier et menuiserie sur mesure.",
    description: "Tables, rangements, chambres et menuiserie intérieure en essences choisies.",
    ordre: 2,
    actif: true,
    publie: false,
    afficherDansNavigation: true,
    nbCategories: 3,
    nbContenus: 4,
    creeLe: "2026-08-14T09:05:00.000Z",
    misAJourLe: "2026-09-27T16:40:00.000Z",
    publieLe: null,
    supprimeLe: null,
  },
  {
    id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03",
    code: "IMMOBILIER",
    nom: "Immobilier",
    slug: "immobilier",
    resume: "Villas, immeubles et terrains.",
    description: "Une offre nurtured par la chantier et la structure, exposée par destination.",
    ordre: 3,
    actif: false,
    publie: false,
    afficherDansNavigation: false,
    nbCategories: 0,
    nbContenus: 2,
    creeLe: "2026-08-15T11:30:00.000Z",
    misAJourLe: "2026-09-20T08:00:00.000Z",
    publieLe: null,
    supprimeLe: null,
  },
] as const;

/**
 * Magasin public en lecture seule (projection publique).
 *
 * Les pages du site Next lisent les données de l'admin via ce magasin.
 * En Phase 6, il sera remplacé par des appels API vers `services/api`.
 */

import type {} from "@/shared/types";

/* ------------------------------------------------------------------ */
/* Types publics                                                      */
/* ------------------------------------------------------------------ */

export interface PlanPublic {
  reference: string;
  titre: string;
  typeBatiment: string;
  superficieM2?: number;
  nbNiveaux?: number;
  nbChambres?: number;
  nbSallesDeBain?: number;
  prixFcfa: number;
  description?: string;
  imageUrl: string;
  altPhoto: string;
  galerie?: string[];
  publie: boolean;
}

export interface BienImmobilierPublic {
  reference: string;
  titre: string;
  type: "VENTE" | "LOCATION";
  localisation: string;
  prixFcfa: number;
  surfaceM2?: number;
  nbPieces?: number;
  nbChambres?: number;
  description?: string;
  imageUrl?: string;
  publie: boolean;
}

export interface ProjetPortfolioPublic {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  location: string;
  year: string;
  surface: string;
  slug: string;
  publie: boolean;
}

export interface SectionPublique {
  id: string;
  nom: string;
  slug: string;
  description?: string;
  publie: boolean;
  ordre: number;
}

/* ------------------------------------------------------------------ */
/* Données de démonstration                                           */
/* ------------------------------------------------------------------ */

const PLANS_PUBLICS: PlanPublic[] = [
  {
    reference: "ST-VILLA-R1-PAD",
    titre: "Villa R+1 patio padouk",
    typeBatiment: "villa",
    superficieM2: 340,
    nbNiveaux: 2,
    nbChambres: 5,
    nbSallesDeBain: 4,
    prixFcfa: 4_500_000,
    description:
      "Villa contemporaine R+1 : structure béton armé, menuiseries en padouk et patio ventilé.",
    imageUrl: "/photos/immobilier/04-79_villa-patio-padouk-facade.png",
    altPhoto: "Villa R+1 patio padouk — façade sur patio padouk",
    galerie: [
      "/photos/immobilier/04-76_villa-achevee-integration-paysagere.png",
      "/photos/immobilier/04-77_sejour-contemporain-lumiere.png",
    ],
    publie: true,
  },
  {
    reference: "ST-R4-ODZA-20",
    titre: "Immeuble R+4 vingt logements",
    typeBatiment: "immeuble",
    superficieM2: 1850,
    nbNiveaux: 5,
    nbChambres: 40,
    nbSallesDeBain: 20,
    prixFcfa: 12_000_000,
    description:
      "Résidence de 20 logements : descente de charges vérifiée, planchers à corps creux, fondations profondes.",
    imageUrl: "/photos/immobilier/04-81_immeuble-odza-facade.png",
    altPhoto: "Immeuble R+4 vingt logements — façade sur rue",
    publie: true,
  },
  {
    reference: "ST-DUPLEX-SIM",
    titre: "Duplex jumelé clé en main",
    typeBatiment: "duplex",
    superficieM2: 210,
    nbNiveaux: 2,
    nbChambres: 4,
    nbSallesDeBain: 3,
    prixFcfa: 3_800_000,
    description:
      "Duplex jumelé livré clé en main : gros œuvre, charpente bois et second œuvre en onze mois.",
    imageUrl: "/photos/immobilier/04-80_duplex-jumele-facade.png",
    altPhoto: "Duplex jumelé clé en main — façade sur jardin",
    publie: true,
  },
  {
    reference: "ST-TERRAIN-NSIM",
    titre: "Terrain viabilisé Nsimalen",
    typeBatiment: "terrain",
    superficieM2: 1000,
    prixFcfa: 15_000_000,
    description:
      "Parcelle viabilisée proche de l'axe Nsimalen, dossier foncier vérifié et bornage joint.",
    imageUrl: "/photos/immobilier/04-49_terrain-nsimalen-bornes.png",
    altPhoto: "Terrain viabilisé Nsimalen — bornage et voie d'accès",
    publie: true,
  },
];

const BIENS_IMMOBILIER_PUBLICS: BienImmobilierPublic[] = [
  {
    reference: "IM-APT-DKR-03",
    titre: "Appartement T3 centre-ville",
    type: "VENTE",
    localisation: "Dakar, Plateau",
    prixFcfa: 45_000_000,
    surfaceM2: 85,
    nbPieces: 4,
    nbChambres: 3,
    description: "Bel appartement traversant, trois chambres, balcon filant.",
    imageUrl: "/photos/immobilier/04-07_villa-patio-padouk-facade.png",
    publie: true,
  },
  {
    reference: "IM-VILLA-SAL-07",
    titre: "Villa avec piscine, Saly",
    type: "LOCATION",
    localisation: "Saly, Petite Côte",
    prixFcfa: 850_000,
    surfaceM2: 240,
    nbPieces: 6,
    nbChambres: 4,
    description: "Villa de plain-pied, piscine privée, jardin paysager, proche plage.",
    imageUrl: "/photos/immobilier/04-08_villa-patio-padouk-facade.png",
    publie: true,
  },
];

const PROJETS_PORTFOLIO_PUBLICS: ProjetPortfolioPublic[] = [
  {
    id: "villa-bastos",
    title: "Villa Bastos",
    description:
      "Villa contemporaine R+1, structure béton armé calculée en zone sismique modérée, menuiseries sur-mesure en padouk.",
    imageUrl: "/photos/immobilier/04-46_villa-bastos-jour.png",
    location: "Bastos, Yaoundé",
    year: "2025",
    surface: "340 m²",
    slug: "villa-bastos-yaounde",
    publie: true,
  },
  {
    id: "immeuble-odza",
    title: "Immeuble R+4 Odza",
    description:
      "Résidence de 20 logements, descente de charges vérifiée, planchers à corps creux et fondations profondes.",
    imageUrl: "/photos/immobilier/04-47_immeuble-odza-jour.png",
    location: "Odza, Yaoundé",
    year: "2024",
    surface: "1 850 m²",
    slug: "immeuble-r4-odza",
    publie: true,
  },
  {
    id: "duplex-simbock",
    title: "Duplex Simbock",
    description:
      "Duplex jumelé livré clé en main : gros œuvre, charpente bois et second œuvre en onze mois.",
    imageUrl: "/photos/immobilier/04-48_duplex-simbock-jardin.png",
    location: "Simbock, Yaoundé",
    year: "2024",
    surface: "210 m²",
    slug: "duplex-simbock",
    publie: true,
  },
  {
    id: "table-reunion-padouk",
    title: "Mobilier de bureau en padouk",
    description:
      "Table de réunion de douze places et console d'accueil, essences locales sélectionnées et finition mate.",
    imageUrl: "/photos/mobilier/04-57_table-reunion-salle-bois.png",
    location: "Atelier, Yaoundé",
    year: "2024",
    surface: "—",
    slug: "mobilier-bureau-padouk",
    publie: true,
  },
];

const SECTIONS_PUBLIES: SectionPublique[] = [
  {
    id: "ingenierie",
    nom: "Ingénierie",
    slug: "ingenierie",
    description: "Calculs de structure, plans d'exécution, suivi de chantier.",
    publie: true,
    ordre: 1,
  },
  {
    id: "ebenisterie",
    nom: "Ébénisterie d'art",
    slug: "ebenisterie",
    description: "Mobilier sur-mesure, essences locales, finition mate ou vernis.",
    publie: true,
    ordre: 2,
  },
  {
    id: "immobilier",
    nom: "Immobilier",
    slug: "immobilier",
    description: "Villas, immeubles et terrains contrôlés jusqu'à la remise des clés.",
    publie: true,
    ordre: 3,
  },
];

/* ------------------------------------------------------------------ */
/* Lectures publiques                                                 */
/* ------------------------------------------------------------------ */

/** Plans publiés, triés par référence. */
export function listPlansPublies(): PlanPublic[] {
  return [...PLANS_PUBLICS].filter((plan) => plan.publie).sort((a, b) =>
    a.reference.localeCompare(b.reference, "fr")
  );
}

/** Trouve un plan publié par sa référence. */
export function trouverPlan(reference: string): PlanPublic | undefined {
  return PLANS_PUBLICS.find(
    (plan) => plan.reference === reference && plan.publie
  );
}

/** Biens immobiliers publiés. */
export function listBiensImmobilierPublies(): BienImmobilierPublic[] {
  return [...BIENS_IMMOBILIER_PUBLICS].filter((bien) => bien.publie);
}

/** Projets portfolio publiés. */
export function listProjetsPortfolioPublies(): ProjetPortfolioPublic[] {
  return [...PROJETS_PORTFOLIO_PUBLICS].filter((projet) => projet.publie);
}

/** Sections publiées, triées par ordre. */
export function listSectionsPubliees(): SectionPublique[] {
  return [...SECTIONS_PUBLIES]
    .filter((section) => section.publie)
    .sort((a, b) => a.ordre - b.ordre);
}
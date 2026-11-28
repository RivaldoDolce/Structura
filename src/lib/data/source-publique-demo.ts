import type { SourcePublique } from "./source-publique";
import type {
  BienImmobilierPublic,
  CategoriePublique,
  PlanPublic,
  ProjetPortfolioPublic,
  SectionPublique,
} from "./types-publics";

/**
 * Adaptateur de démonstration de la projection publique.
 *
 * C'est la seule copie des données fictives du site. Les pages ne l'importent
 * jamais directement : elles passent par `magasinPublic`. En Phase 6, cet
 * adaptateur est remplacé par un adaptateur HTTP dans le point de composition,
 * sans changer les écrans.
 *
 * Les identifiants des sections et des catégories reprennent ceux de l'admin
 * pour que les deux démos racontent la même chose. Les états de publication
 * décrivent le site vitrine réel : les trois métiers sont ouverts.
 */

export const PLANS_PUBLICS_DEMO: readonly PlanPublic[] = [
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

export const BIENS_IMMOBILIERS_PUBLICS_DEMO: readonly BienImmobilierPublic[] = [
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
    imageUrl: "/photos/immobilier/04-79_villa-patio-padouk-facade.png",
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
    imageUrl: "/photos/immobilier/04-76_villa-achevee-integration-paysagere.png",
    publie: true,
  },
];

export const PROJETS_PORTFOLIO_PUBLICS_DEMO: readonly ProjetPortfolioPublic[] = [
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

export const SECTIONS_PUBLIQUES_DEMO: readonly SectionPublique[] = [
  {
    id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    nom: "Ingénierie",
    slug: "ingenierie",
    resume: "Études, structure et suivi de chantier.",
    description: "Calculs de structure, plans d'exécution, suivi de chantier.",
    ordre: 1,
    afficherDansNavigation: true,
    publie: true,
  },
  {
    id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    nom: "Ébénisterie d'art",
    slug: "ebenisterie",
    resume: "Mobilier et menuiserie sur mesure.",
    description: "Mobilier sur-mesure, essences locales, finition mate ou vernis.",
    ordre: 2,
    afficherDansNavigation: true,
    publie: true,
  },
  {
    id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03",
    nom: "Immobilier",
    slug: "immobilier",
    resume: "Villas, immeubles et terrains.",
    description: "Villas, immeubles et terrains contrôlés jusqu'à la remise des clés.",
    ordre: 3,
    afficherDansNavigation: true,
    publie: true,
  },
];

export const CATEGORIES_PUBLIQUES_DEMO: readonly CategoriePublique[] = [
  {
    id: "a1b2c3d4-1111-4aaa-8aaa-111111111111",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    parentId: null,
    nom: "Gros oeuvre",
    slug: "gros-oeuvre",
    ordre: 0,
    publie: true,
  },
  {
    id: "a1b2c3d4-2222-4aaa-8aaa-222222222222",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    parentId: "a1b2c3d4-1111-4aaa-8aaa-111111111111",
    nom: "Fondations",
    slug: "fondations",
    ordre: 0,
    publie: true,
  },
  {
    id: "a1b2c3d4-3333-4aaa-8aaa-333333333333",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    parentId: "a1b2c3d4-2222-4aaa-8aaa-222222222222",
    nom: "Semelles",
    slug: "semelles",
    ordre: 0,
    publie: false,
  },
  {
    id: "a1b2c3d4-4444-4aaa-8aaa-444444444444",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    parentId: null,
    nom: "Second oeuvre",
    slug: "second-oeuvre",
    ordre: 1,
    publie: false,
  },
  {
    id: "b1b2c3d4-1111-4bbb-8bbb-111111111111",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    parentId: null,
    nom: "Tables",
    slug: "tables",
    ordre: 0,
    publie: true,
  },
  {
    id: "b1b2c3d4-2222-4bbb-8bbb-222222222222",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    parentId: null,
    nom: "Rangements",
    slug: "rangements",
    ordre: 1,
    publie: false,
  },
];

export class SourcePubliqueDemo implements SourcePublique {
  async listerPlans(): Promise<readonly PlanPublic[]> {
    return PLANS_PUBLICS_DEMO;
  }

  async listerBiensImmobiliers(): Promise<readonly BienImmobilierPublic[]> {
    return BIENS_IMMOBILIERS_PUBLICS_DEMO;
  }

  async listerProjetsPortfolio(): Promise<readonly ProjetPortfolioPublic[]> {
    return PROJETS_PORTFOLIO_PUBLICS_DEMO;
  }

  async listerSections(): Promise<readonly SectionPublique[]> {
    return SECTIONS_PUBLIQUES_DEMO;
  }

  async listerCategories(): Promise<readonly CategoriePublique[]> {
    return CATEGORIES_PUBLIQUES_DEMO;
  }
}

export const sourcePubliqueDemo = new SourcePubliqueDemo();

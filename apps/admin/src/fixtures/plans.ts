import type { Plan } from "@/schemas/plan";

/**
 * Plans de démonstration du catalogue.
 *
 * Huit lignes : quatre plans publiés, deux brouillons et deux archivés. Les
 * quatre premiers reprennent les références, les prix et les descriptions du
 * site public ; les quatre autres exercent les états de travail avec les
 * images restantes de la médiathèque.
 *
 * Aucun texte ne prétend à une mesure inventée : les superficies et les prix
 * viennent du catalogue public quand ils existent. Les compteurs de ventes
 * sont des valeurs de démonstration, en lecture seule — le domaine commerce
 * les alimentera en Phase 5.
 *
 * L'image `…0a` (macro iroko) reste volontairement libre pour les tests
 * d'usages, et le cannage (`…09`) conserve son unique référence du portfolio.
 * Les compteurs de `MEDIAS_DEMO` incluent chacune de ces lignes.
 *
 * Ces plans ne sont lus que par `MockAdminRepository` : en Phase 6, ils
 * disparaissent au profit de la table `Plan`.
 */
export const PLANS_DEMO: readonly Plan[] = [
  {
    id: "9f1e2d3a-0001-4c5d-8e9f-000000000001",
    reference: "ST-VILLA-R1-PAD",
    titre: "Villa R+1 patio padouk",
    typeBatiment: "villa",
    prixFcfa: 4_500_000,
    superficieM2: 340,
    nbNiveaux: 2,
    nbChambres: 5,
    nbSallesDeBain: 4,
    description:
      "Villa contemporaine R+1 : structure béton armé, menuiseries en padouk et patio ventilé. Le plan complet couvre les fondations, les élévations et le second œuvre.",
    caracteristiques: [
      "Patio ventilé",
      "Menuiseries en padouk",
      "Structure béton armé",
      "Étude de sol et fondations",
    ],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07",
    fichierMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d",
    galerie: [
      "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02",
      "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c06",
    ],
    nbVentes: 12,
    statut: "PUBLIE",
    publieLe: "2026-10-02T09:00:00.000Z",
    creeLe: "2026-09-10T08:00:00.000Z",
    misAJourLe: "2026-10-28T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "9f1e2d3a-0002-4c5d-8e9f-000000000002",
    reference: "ST-R4-ODZA-20",
    titre: "Immeuble R+4 vingt logements",
    typeBatiment: "immeuble",
    prixFcfa: 12_000_000,
    superficieM2: 1850,
    nbNiveaux: 5,
    nbChambres: 40,
    nbSallesDeBain: 20,
    description:
      "Résidence de vingt logements : descente de charges vérifiée, planchers à corps creux et fondations profondes. Le plan complet détaille chaque niveau et les réservations techniques.",
    caracteristiques: [
      "Vingt logements",
      "Fondations profondes",
      "Planchers à corps creux",
      "Descente de charges vérifiée",
    ],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c03",
    fichierMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d",
    galerie: ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c06"],
    nbVentes: 3,
    statut: "PUBLIE",
    publieLe: "2026-09-30T09:00:00.000Z",
    creeLe: "2026-08-22T08:00:00.000Z",
    misAJourLe: "2026-10-27T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "9f1e2d3a-0003-4c5d-8e9f-000000000003",
    reference: "ST-DUPLEX-SIM",
    titre: "Duplex jumelé clé en main",
    typeBatiment: "duplex",
    prixFcfa: 3_800_000,
    superficieM2: 210,
    nbNiveaux: 2,
    nbChambres: 4,
    nbSallesDeBain: 3,
    description:
      "Duplex jumelé livré clé en main : gros œuvre, charpente bois et second œuvre conduits sur un même chantier en onze mois. Le plan complet inclut les deux logements mitoyens.",
    caracteristiques: [
      "Deux logements mitoyens",
      "Charpente bois",
      "Livraison en onze mois",
      "Second œuvre compris",
    ],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c05",
    fichierMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d",
    galerie: ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c03"],
    nbVentes: 7,
    statut: "PUBLIE",
    publieLe: "2026-09-28T09:00:00.000Z",
    creeLe: "2026-08-15T08:00:00.000Z",
    misAJourLe: "2026-10-25T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "9f1e2d3a-0004-4c5d-8e9f-000000000004",
    reference: "ST-TERRAIN-NSIM",
    titre: "Terrain viabilisé Nsimalen",
    typeBatiment: "terrain",
    prixFcfa: 15_000_000,
    superficieM2: 1000,
    nbNiveaux: null,
    nbChambres: null,
    nbSallesDeBain: null,
    description:
      "Parcelle viabilisée proche de l'axe Nsimalen, dossier foncier vérifié et bornage joint. Le plan complet rassemble le relevé topographique et les pièces du dossier.",
    caracteristiques: [
      "Dossier foncier vérifié",
      "Bornage joint",
      "Proche de l'axe Nsimalen",
    ],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c06",
    fichierMediaId: null,
    galerie: ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02"],
    nbVentes: 0,
    statut: "PUBLIE",
    publieLe: "2026-09-25T09:00:00.000Z",
    creeLe: "2026-08-05T08:00:00.000Z",
    misAJourLe: "2026-10-24T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "9f1e2d3a-0005-4c5d-8e9f-000000000005",
    reference: "ST-VILLA-R2-MFOU",
    titre: "Villa R+2 Mfou",
    typeBatiment: "villa",
    prixFcfa: 5_200_000,
    superficieM2: 420,
    nbNiveaux: 3,
    nbChambres: 6,
    nbSallesDeBain: 5,
    description:
      "Villa contemporaine R+2 avec patio traversant et menuiseries en padouk. Le chiffrage est en cours de validation ; le plan complet sera joint avant publication.",
    caracteristiques: [
      "Patio traversant",
      "Menuiseries en padouk",
      "Toiture-terrasse accessible",
    ],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07",
    fichierMediaId: null,
    galerie: [],
    nbVentes: 0,
    statut: "BROUILLON",
    publieLe: null,
    creeLe: "2026-09-26T08:00:00.000Z",
    misAJourLe: "2026-10-22T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "9f1e2d3a-0006-4c5d-8e9f-000000000006",
    reference: "ST-IMM-R5-BASTOS",
    titre: "Immeuble R+5 Bastos",
    typeBatiment: "immeuble",
    prixFcfa: 18_500_000,
    superficieM2: 2400,
    nbNiveaux: 6,
    nbChambres: 48,
    nbSallesDeBain: 24,
    description:
      "Immeuble de standing en cours d'étude : commerces en rez-de-chaussée et cinq niveaux de logements. Le plan complet sera joint après validation du bureau d'études.",
    caracteristiques: [
      "Commerces en rez-de-chaussée",
      "Cinq niveaux de logements",
      "Étude structure en cours",
    ],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c03",
    fichierMediaId: null,
    galerie: [],
    nbVentes: 0,
    statut: "BROUILLON",
    publieLe: null,
    creeLe: "2026-09-12T08:00:00.000Z",
    misAJourLe: "2026-10-21T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "9f1e2d3a-0007-4c5d-8e9f-000000000007",
    reference: "ST-DUPLEX-AKON",
    titre: "Duplex Akon",
    typeBatiment: "duplex",
    prixFcfa: 3_200_000,
    superficieM2: 180,
    nbNiveaux: 2,
    nbChambres: 3,
    nbSallesDeBain: 2,
    description:
      "Duplex livré en 2024, archivé au catalogue : le modèle n'est plus commercialisé, la fiche reste consultable pour référence.",
    caracteristiques: ["Trois chambres", "Deux salles de bain", "Livré en 2024"],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c05",
    fichierMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d",
    galerie: ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c03"],
    nbVentes: 4,
    statut: "ARCHIVE",
    publieLe: null,
    creeLe: "2026-06-20T08:00:00.000Z",
    misAJourLe: "2026-10-15T10:00:00.000Z",
    supprimeLe: "2026-10-15T10:00:00.000Z",
  },
  {
    id: "9f1e2d3a-0008-4c5d-8e9f-000000000008",
    reference: "ST-TERRAIN-ODZA",
    titre: "Terrain viabilisé Odza",
    typeBatiment: "terrain",
    prixFcfa: 9_500_000,
    superficieM2: 600,
    nbNiveaux: null,
    nbChambres: null,
    nbSallesDeBain: null,
    description:
      "Parcelle viabilisée à Odza, retirée du catalogue après la vente du dernier lot. La fiche reste consultable pour les dossiers en cours.",
    caracteristiques: ["Voie d'accès bitumée", "Deux lots d'origine"],
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c06",
    fichierMediaId: null,
    galerie: [],
    nbVentes: 0,
    statut: "ARCHIVE",
    publieLe: null,
    creeLe: "2026-05-18T08:00:00.000Z",
    misAJourLe: "2026-09-30T10:00:00.000Z",
    supprimeLe: "2026-09-30T10:00:00.000Z",
  },
];

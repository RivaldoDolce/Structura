import type { ProjetPortfolio } from "@/schemas/portfolio";

/**
 * Réalisations de démonstration.
 *
 * Huit lignes, dont quatre réalisations du site public dont la médiathèque
 * possède la photo réelle (Villa Bastos, Duplex Simbock, Coulage de dalle R+2,
 * Mobilier de bureau en padouk). Les quatre autres exercent les états brouillon
 * et archivé avec les images restantes ; l'image `…0a` (macro iroko) reste
 * volontairement libre pour les tests d'usages.
 *
 * Les compteurs d'usages de `MEDIAS_DEMO` incluent ces références. Aucun texte
 * ne prétend à une mesure : les surfaces et les années reprennent les données
 * publiques quand elles existent, les autres fiches restent sans surface.
 *
 * Ces lignes ne sont lues que par `MockAdminRepository` : en Phase 6, elles
 * disparaissent au profit de la table `PortfolioProject`.
 */
export const PROJETS_PORTFOLIO_DEMO: readonly ProjetPortfolio[] = [
  {
    id: "0f1e2d3a-0001-4c5d-8e9f-000000000001",
    titre: "Villa Bastos",
    slug: "villa-bastos",
    resume:
      "Villa contemporaine R+1, structure béton armé calculée en zone sismique modérée, menuiseries sur-mesure en padouk.",
    description:
      "La villa est livrée clé en main : étude de structure, fondations, élévations et second œuvre ont été conduits sur un même chantier. Les menuiseries intérieures en padouk ont été dessinées avec les propriétaires, puis façonnées à l'atelier avant la pose.",
    localisation: "Bastos, Yaoundé",
    annee: 2025,
    surface: "340 m²",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03",
    categorieId: null,
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07",
    galerie: [],
    contenusAssocies: [
      "0c1e2d3a-0001-4b5c-8d9e-000000000001",
      "0c1e2d3a-0002-4b5c-8d9e-000000000002",
    ],
    statut: "PUBLIE",
    publieLe: "2026-10-02T09:00:00.000Z",
    creeLe: "2026-09-18T08:00:00.000Z",
    misAJourLe: "2026-10-20T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0f1e2d3a-0002-4c5d-8e9f-000000000002",
    titre: "Duplex Simbock",
    slug: "duplex-simbock",
    resume:
      "Duplex jumelé livré clé en main : fondations, structure et second œuvre coordonnés sur un même chantier.",
    description:
      "Le chantier a réuni deux logements mitoyens, avec une descente de charges vérifiée à chaque niveau. La galerie montre le coulage de la dalle, moment où les choix de structure deviennent visibles.",
    localisation: "Simbock, Yaoundé",
    annee: 2024,
    surface: "210 m²",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03",
    categorieId: null,
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c05",
    galerie: ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c03"],
    contenusAssocies: [
      "0c1e2d3a-0003-4b5c-8d9e-000000000003",
      "0c1e2d3a-0004-4b5c-8d9e-000000000004",
    ],
    statut: "PUBLIE",
    publieLe: "2026-09-28T09:00:00.000Z",
    creeLe: "2026-09-02T08:00:00.000Z",
    misAJourLe: "2026-10-19T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0f1e2d3a-0003-4c5d-8e9f-000000000003",
    titre: "Coulage de dalle R+2",
    slug: "coulage-dalle-r2",
    resume:
      "Préparation, ferraillage et coulage d'une dalle de niveau R+2, avec contrôle des aplombs et de la cure.",
    description:
      "La dalle a été coulée après vérification du ferraillage et des réservations. La galerie montre le chef de chantier au moment de la lecture des plans, avant l'ouverture de la benne.",
    localisation: "Yaoundé",
    annee: 2025,
    surface: "180 m²",
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
    categorieId: "a1b2c3d4-1111-4aaa-8aaa-111111111111",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c03",
    galerie: ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c06"],
    contenusAssocies: [
      "0c1e2d3a-0002-4b5c-8d9e-000000000002",
      "0c1e2d3a-0005-4b5c-8d9e-000000000005",
    ],
    statut: "PUBLIE",
    publieLe: "2026-09-20T09:00:00.000Z",
    creeLe: "2026-08-25T08:00:00.000Z",
    misAJourLe: "2026-10-18T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0f1e2d3a-0004-4c5d-8e9f-000000000004",
    titre: "Mobilier de bureau en padouk",
    slug: "mobilier-bureau-padouk",
    resume:
      "Table de réunion et console assorties, dessinées pour un plateau de douze personnes et façonnées à l'atelier.",
    description:
      "La table monobloc et la console partagent la même essence et le même profil de piétement. Le plateau a été assemblé à plat, puis fini à l'huile pour laisser respirer la veinure du padouk.",
    localisation: "Atelier, Yaoundé",
    annee: 2024,
    surface: null,
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    categorieId: "b1b2c3d4-1111-4bbb-8bbb-111111111111",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01",
    galerie: [
      "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0b",
      "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02",
    ],
    contenusAssocies: [
      "0c1e2d3a-0007-4b5c-8d9e-000000000007",
      "0c1e2d3a-0009-4b5c-8d9e-000000000009",
    ],
    statut: "PUBLIE",
    publieLe: "2026-09-12T09:00:00.000Z",
    creeLe: "2026-08-20T08:00:00.000Z",
    misAJourLe: "2026-10-17T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0f1e2d3a-0005-4c5d-8e9f-000000000005",
    titre: "Bibliothèque en ébène",
    slug: "bibliotheque-ebene",
    resume:
      "Bibliothèque basse en ébène massif, pensée pour un salon traversant et une collection de livres d'art.",
    description:
      "Le meuble est en cours de finition. La galerie montre le détail du cannage qui habille les portes coulissantes ; la fiche sera publiée quand la pose sera réceptionnée.",
    localisation: "Atelier, Yaoundé",
    annee: 2023,
    surface: null,
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    categorieId: "b1b2c3d4-2222-4bbb-8bbb-222222222222",
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c08",
    galerie: ["c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c09"],
    contenusAssocies: ["0c1e2d3a-0008-4b5c-8d9e-000000000008"],
    statut: "BROUILLON",
    publieLe: null,
    creeLe: "2026-08-12T08:00:00.000Z",
    misAJourLe: "2026-10-16T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0f1e2d3a-0006-4c5d-8e9f-000000000006",
    titre: "Chambre en bubinga",
    slug: "chambre-bubinga",
    resume:
      "Chambre complète en bubinga : lit, chevets et tête de lit appareillée, livrés et posés.",
    description:
      "L'ensemble a été livré et posé. La fiche est archivée : elle documente un travail terminé et ne se publie plus.",
    localisation: "Atelier, Yaoundé",
    annee: 2022,
    surface: null,
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    categorieId: null,
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c04",
    galerie: [],
    contenusAssocies: ["0c1e2d3a-0009-4b5c-8d9e-000000000009"],
    statut: "ARCHIVE",
    publieLe: null,
    creeLe: "2026-07-10T08:00:00.000Z",
    misAJourLe: "2026-09-30T10:00:00.000Z",
    supprimeLe: "2026-09-30T10:00:00.000Z",
  },
  {
    id: "0f1e2d3a-0007-4c5d-8e9f-000000000007",
    titre: "Console en iroko",
    slug: "console-iroko",
    resume:
      "Console en iroko massif, piétement fuselé et plateau droit, pour une entrée ou un séjour.",
    description: null,
    localisation: "Atelier, Yaoundé",
    annee: 2026,
    surface: null,
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    categorieId: null,
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0b",
    galerie: [],
    contenusAssocies: [],
    statut: "BROUILLON",
    publieLe: null,
    creeLe: "2026-09-22T08:00:00.000Z",
    misAJourLe: "2026-10-14T09:00:00.000Z",
    supprimeLe: null,
  },
  {
    id: "0f1e2d3a-0008-4c5d-8e9f-000000000008",
    titre: "Atelier — façonnage",
    slug: "atelier-faconnage",
    resume:
      "Série de pièces façonnées à l'atelier, de l'assemblage à la finition.",
    description: null,
    localisation: "Atelier, Yaoundé",
    annee: 2026,
    surface: null,
    sectionId: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
    categorieId: null,
    couvertureMediaId: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0c",
    galerie: [],
    contenusAssocies: [],
    statut: "ARCHIVE",
    publieLe: null,
    creeLe: "2026-06-15T08:00:00.000Z",
    misAJourLe: "2026-08-30T09:00:00.000Z",
    supprimeLe: "2026-08-30T09:00:00.000Z",
  },
];

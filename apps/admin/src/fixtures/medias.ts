import { cleStockage } from "@/domaine/media";

import type { MediaAsset } from "@/schemas/media";

/**
 * Actifs de démonstration de la médiathèque.
 *
 * Ce sont de **vraies photos du site**, copiées dans
 * `apps/admin/public/demo-medias` : poids et dimensions sont ceux des fichiers
 * servis, pas des valeurs inventées — une grille de rectangles gris ne dirait
 * rien de la densité, du cadrage ni du point focal. Les libellés sont ceux du
 * contenu public ; les usages (`nbUtilisations`) sont des valeurs de
 * démonstration, jamais présentées comme une mesure réelle.
 *
 * Ces lignes ne sont lues que par `MockAdminRepository` : en Phase 6 elles
 * disparaissent au profit des actifs de stockage (`§19`). Les documents n'ont ni
 * aperçu ni dimension intrinsèque : `publicUrl` et les dimensions sont `null`,
 * état que l'écran sait montrer (planche technique) au lieu de l'inventer.
 */

/** Ce qu'une photo de démonstration apporte à sa fiche : le reste est constant. */
interface FicheImage {
  id: string;
  nomFichier: string;
  dossier: string | null;
  tailleOctets: number;
  largeur: number;
  hauteur: number;
  creeLe: string;
  altText: string;
  titre?: string;
  legende?: string;
  misAJourLe?: string;
  pointFocalX?: number;
  pointFocalY?: number;
  nbUtilisations?: number;
}

/** Ce qu'un document de démonstration apporte à sa fiche. */
interface FicheDocument {
  id: string;
  nomFichier: string;
  dossier: string | null;
  tailleOctets: number;
  creeLe: string;
  titre: string;
  nbUtilisations: number;
  archiveLe?: string;
}

function image(fiche: FicheImage): MediaAsset {
  return {
    id: fiche.id,
    storageKey: cleStockage(fiche.dossier, fiche.nomFichier),
    publicUrl: `/demo-medias/${fiche.nomFichier}`,
    nomFichier: fiche.nomFichier,
    mimeType: "image/webp",
    tailleOctets: fiche.tailleOctets,
    largeur: fiche.largeur,
    hauteur: fiche.hauteur,
    altText: fiche.altText,
    titre: fiche.titre ?? null,
    legende: fiche.legende ?? null,
    dossier: fiche.dossier,
    pointFocalX: fiche.pointFocalX ?? null,
    pointFocalY: fiche.pointFocalY ?? null,
    statut: "READY",
    nbUtilisations: fiche.nbUtilisations ?? 0,
    creeLe: fiche.creeLe,
    misAJourLe: fiche.misAJourLe ?? fiche.creeLe,
    supprimeLe: null,
  };
}

function document_(fiche: FicheDocument): MediaAsset {
  return {
    id: fiche.id,
    storageKey: cleStockage(fiche.dossier, fiche.nomFichier),
    publicUrl: null,
    nomFichier: fiche.nomFichier,
    mimeType: "application/pdf",
    tailleOctets: fiche.tailleOctets,
    largeur: null,
    hauteur: null,
    altText: null,
    titre: fiche.titre,
    legende: null,
    dossier: fiche.dossier,
    pointFocalX: null,
    pointFocalY: null,
    statut: fiche.archiveLe ? "ARCHIVED" : "READY",
    nbUtilisations: fiche.nbUtilisations,
    creeLe: fiche.creeLe,
    misAJourLe: fiche.archiveLe ?? fiche.creeLe,
    supprimeLe: fiche.archiveLe ?? null,
  };
}

/** Les douze photos de démonstration, de l'import le plus récent au plus ancien. */
const IMAGES_DEMO: readonly MediaAsset[] = [
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c01",
    nomFichier: "table-reunion-salle-bois.webp",
    dossier: "marque",
    tailleOctets: 80_460,
    largeur: 1229,
    hauteur: 768,
    creeLe: "2026-10-12T08:20:00.000Z",
    nbUtilisations: 3,
    titre: "Salle de réunion — table monobloc",
    altText:
      "Table de réunion monobloc en bois massif dans une salle aux murs clairs, chaises alignées de part et d'autre.",
  }),
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c02",
    nomFichier: "macro-padouk.webp",
    dossier: "essences",
    tailleOctets: 99_842,
    largeur: 1024,
    hauteur: 1024,
    creeLe: "2026-10-09T15:10:00.000Z",
    misAJourLe: "2026-10-10T08:05:00.000Z",
    nbUtilisations: 5,
    titre: "Padouk — veinure",
    altText: "Macro du grain d'une pièce de padouk rouge sombre, veinure serrée sur toute l'image.",
    legende: "Échantillon scié et raboté à l'atelier.",
  }),
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c03",
    nomFichier: "coulage-dalle-beton.webp",
    dossier: "chantiers",
    tailleOctets: 109_354,
    largeur: 1344,
    hauteur: 768,
    creeLe: "2026-10-02T11:30:00.000Z",
    nbUtilisations: 8,
    titre: "Coulage d'une dalle",
    altText:
      "Dalle de béton frais coulée sur une surface coffrée, ouvriers accroupis et poutrelles à l'arrière-plan.",
  }),
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c04",
    nomFichier: "lit-bubinga-chambre.webp",
    dossier: "atelier",
    tailleOctets: 79_622,
    largeur: 1229,
    hauteur: 768,
    creeLe: "2026-09-29T07:05:00.000Z",
    nbUtilisations: 2,
    titre: "Lit en bubinga",
    altText: "Lit à cadre massif en bubinga dans une chambre claire, tête de lit appareillée.",
  }),
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c05",
    nomFichier: "duplex-jumele-facade.webp",
    dossier: "immobilier",
    tailleOctets: 39_384,
    largeur: 780,
    hauteur: 300,
    creeLe: "2026-09-24T14:00:00.000Z",
    pointFocalX: 0.5,
    pointFocalY: 0.45,
    nbUtilisations: 4,
    titre: "Duplex jumelé — façade",
    altText: "Façade de deux duplex jumelés identiques, enduit clair et menuiseries sombres.",
    legende: "Vue de façade depuis la voie, cadrage panoramique.",
  }),
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c06",
    nomFichier: "portrait-ingenieur-casque-plan.webp",
    dossier: "chantiers",
    tailleOctets: 85_942,
    largeur: 813,
    hauteur: 810,
    creeLe: "2026-09-21T10:15:00.000Z",
    pointFocalX: 0.5,
    pointFocalY: 0.3,
    nbUtilisations: 6,
    titre: "Chef de chantier — lecture de plan",
    altText: "Ingénieur casqué penché sur un plan déroulé, sur un chantier en cours.",
  }),
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c07",
    nomFichier: "villa-patio-padouk-facade.webp",
    dossier: "immobilier",
    tailleOctets: 45_054,
    largeur: 739,
    hauteur: 415,
    creeLe: "2026-09-17T16:25:00.000Z",
    pointFocalX: 0.45,
    pointFocalY: 0.55,
    nbUtilisations: 4,
    titre: "Villa — façade sur patio",
    altText: "Villa de plain-pied ouverte sur un patio intérieur, façade en bois et enduit clair.",
  }),
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c08",
    nomFichier: "bibliotheque-ebene.webp",
    dossier: null,
    tailleOctets: 67_126,
    largeur: 1344,
    hauteur: 768,
    creeLe: "2026-09-11T08:40:00.000Z",
    nbUtilisations: 2,
    titre: "Bibliothèque en ébène",
    altText:
      "Bibliothèque basse en ébène massif adossée à un mur clair, tablettes garnies de livres.",
  }),
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c09",
    nomFichier: "cannage-rotin-detail.webp",
    dossier: "atelier",
    tailleOctets: 111_906,
    largeur: 1365,
    hauteur: 768,
    creeLe: "2026-09-08T13:05:00.000Z",
    nbUtilisations: 2,
    titre: "Cannage — détail",
    altText: "Détail d'un cannage en rotin tendu sur un cadre de bois clair.",
  }),
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0a",
    nomFichier: "macro-iroko.webp",
    dossier: "essences",
    tailleOctets: 100_302,
    largeur: 1024,
    hauteur: 1024,
    creeLe: "2026-09-03T09:55:00.000Z",
    nbUtilisations: 0,
    altText: "Macro du grain d'un plateau d'iroko, fibre droite et légèrement ondulée.",
  }),
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0b",
    nomFichier: "console-iroko.webp",
    dossier: "atelier",
    tailleOctets: 26_582,
    largeur: 864,
    hauteur: 1152,
    creeLe: "2026-08-28T15:35:00.000Z",
    pointFocalX: 0.5,
    pointFocalY: 0.35,
    nbUtilisations: 3,
    titre: "Console en iroko",
    altText: "Console en iroko massif devant un mur clair, piétement fuselé et plateau droit.",
  }),
  image({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0c",
    nomFichier: "atelier-faconnage-ebenisterie.webp",
    dossier: "atelier",
    tailleOctets: 64_670,
    largeur: 1024,
    hauteur: 768,
    creeLe: "2026-08-22T10:05:00.000Z",
    nbUtilisations: 3,
    titre: "Atelier — façonnage",
    altText: "Établi d'atelier couvert d'outils à main et de pièces de bois en cours d'assemblage.",
  }),
];

/** Les deux documents, dont un archivé : l'écran doit savoir montrer les deux. */
const DOCUMENTS_DEMO: readonly MediaAsset[] = [
  document_({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0d",
    nomFichier: "plan-structure-r2.pdf",
    dossier: "chantiers",
    tailleOctets: 1_248_576,
    creeLe: "2026-10-07T09:45:00.000Z",
    titre: "Plan de structure — révision 2",
    nbUtilisations: 4,
  }),
  document_({
    id: "c1a2b3d4-0e1f-4a2b-8c3d-4e5f6a7b8c0e",
    nomFichier: "ancien-plan-masse.pdf",
    dossier: "chantiers",
    tailleOctets: 3_768_320,
    creeLe: "2026-08-20T09:00:00.000Z",
    titre: "Ancien plan de masse",
    nbUtilisations: 0,
    archiveLe: "2026-09-30T10:20:00.000Z",
  }),
];

export const MEDIAS_DEMO: readonly MediaAsset[] = [...IMAGES_DEMO, ...DOCUMENTS_DEMO];

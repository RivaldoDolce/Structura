import type { SocleTableauDeBord } from "@/schemas/admin";

/**
 * Tableau de bord de démonstration.
 *
 * Ces valeurs illustrent le format attendu par l'API de Phase 6 : elles ne
 * sont lues que par `MockAdminRepository`, jamais par un écran. Les montants,
 * volumes et délais sont fictifs — aucun n'est présenté comme une mesure
 * réelle de la plateforme.
 */
export const TABLEAU_DE_BORD: SocleTableauDeBord = {
  compteurs: {
    leadsNouveaux: 7,
    devisATraiter: 3,
    commandesEnAttente: 2,
    contenusBrouillons: 5,
  },

  aTraiter: [
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a01",
      module: "leads",
      type: "LEAD",
      libelle: "Estimation villa R+2 — Biyem-Assi",
      detail: "WhatsApp · non assigné depuis 2 h",
      priorite: "HAUTE",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a02",
      module: "devis",
      type: "DEVIS",
      libelle: "Dalle R+1 — Mokolo, rénovation",
      detail: "Réponse attendue avant le 01/10",
      priorite: "HAUTE",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a03",
      module: "commandes",
      type: "COMMANDE",
      libelle: "Plan PR-2026-014 — encaissement en attente",
      detail: "CinetPay · relance possible",
      priorite: "MOYENNE",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a04",
      module: "contenus",
      type: "CONTENU",
      libelle: "Présentation de l'atelier d'ébénisterie",
      detail: "Brouillon inachevé depuis 6 jours",
      priorite: "BASSE",
    },
  ],

  sectionsModifiees: [
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a11",
      nom: "Ingénierie & construction",
      statut: "PUBLIE",
      modifieLe: "2026-09-28T09:12:00.000Z",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a12",
      nom: "Ébénisterie d'art",
      statut: "PUBLIE",
      modifieLe: "2026-09-27T15:48:00.000Z",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a13",
      nom: "Immobilier",
      statut: "BROUILLON",
      modifieLe: "2026-09-26T11:03:00.000Z",
    },
  ],

  publicationsRecentes: [
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a21",
      titre: "Ferraillage dalle R+1",
      origine: "CONTENU",
      publieLe: "2026-09-28T08:40:00.000Z",
      auteur: "Samuel Talla",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a22",
      titre: "Villa 4 chambres — PR-2026-014",
      origine: "PLAN",
      publieLe: "2026-09-27T17:05:00.000Z",
      auteur: "Samuel Talla",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a23",
      titre: "Lit en bubinga sur mesure",
      origine: "PRODUIT",
      publieLe: "2026-09-26T10:22:00.000Z",
      auteur: "Samuel Talla",
    },
  ],

  alertes: [
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a31",
      niveau: "ATTENTION",
      message: "3 plans publiés sans image de couverture.",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a32",
      niveau: "INFO",
      message: "Aucune session ouverte depuis plus de 24 h hors équipe chantier.",
    },
  ],

  activite: [
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a41",
      acteur: "Samuel Talla",
      action: "PUBLISH",
      entite: "Contenu",
      libelle: "a publié « Ferraillage dalle R+1 »",
      date: "2026-09-28T08:40:00.000Z",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a42",
      acteur: "Samuel Talla",
      action: "UPDATE",
      entite: "Section",
      libelle: "a modifié « Ingénierie & construction »",
      date: "2026-09-28T09:12:00.000Z",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a43",
      acteur: "Système",
      action: "MEDIA_UPLOAD",
      entite: "Média",
      libelle: "a indexé 12 fichiers de la médiathèque",
      date: "2026-09-27T22:05:00.000Z",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a44",
      acteur: "Samuel Talla",
      action: "ARCHIVE",
      entite: "Contenu",
      libelle: "a archivé « Offre d'essences — janvier »",
      date: "2026-09-27T14:31:00.000Z",
    },
    {
      id: "8f2f0a4e-1c6b-4f9a-9a71-3c1d2e5f6a45",
      acteur: "Samuel Talla",
      action: "LOGIN",
      entite: "Session",
      libelle: "s'est connecté",
      date: "2026-09-28T07:15:00.000Z",
    },
  ],
};

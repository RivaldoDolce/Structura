import { describe, expect, it } from "vitest";

import { schemaSession, schemaTableauDeBord } from "@/schemas/admin";
import type { TableauDeBord } from "@/schemas/admin";

/**
 * Toute donnée entre dans l'application par un schéma : une fixture corrompue
 * doit faire échouer ce test, jamais figer un écran. Les cas négatifs sont
 * volontairement hostiles (rôle inconnu, compteur négatif, statut hors
 * catalogue, date illisible) — c'est précisément ce qu'un transport finira
 * par renvoyer un jour.
 */
const sessionValide = {
  utilisateur: {
    id: "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed",
    prenom: "Samuel",
    nom: "Talla",
    email: "samuel.talla@structura.cm",
    role: "ADMIN",
    derniereConnexion: "2026-09-28T07:15:00.000Z",
  },
  permissions: ["dashboard.read", "sections.read"],
} as const;

const dashboardValide: TableauDeBord = {
  compteurs: {
    leadsNouveaux: 7,
    devisATraiter: 4,
    commandesEnAttente: 2,
    contenusBrouillons: 5,
  },
  aTraiter: [
    {
      id: "550e8400-e29b-41d4-a716-446655440000",
      module: "leads",
      type: "LEAD",
      libelle: "Estimation villa R+2 — Biyem-Assi",
      detail: "WhatsApp · il y a 2 h",
      priorite: "HAUTE",
    },
  ],
  sectionsModifiees: [
    {
      id: "550e8400-e29b-41d4-a716-446655440001",
      nom: "Ingénierie & construction",
      statut: "PUBLIE",
      modifieLe: "2026-09-27T14:05:00.000Z",
    },
  ],
  publicationsRecentes: [
    {
      id: "550e8400-e29b-41d4-a716-446655440002",
      titre: "Ferraillage dalle R+1",
      origine: "CONTENU",
      publieLe: "2026-09-27T16:40:00.000Z",
      auteur: "Samuel Talla",
    },
  ],
  alertes: [
    {
      id: "550e8400-e29b-41d4-a716-446655440003",
      niveau: "ATTENTION",
      message: "3 plans sans image de couverture.",
    },
  ],
  activite: [
    {
      id: "550e8400-e29b-41d4-a716-446655440004",
      acteur: "Samuel Talla",
      action: "PUBLISH",
      entite: "Contenu",
      libelle: "a publié « Ferraillage dalle R+1 »",
      date: "2026-09-27T16:40:00.000Z",
    },
  ],
  serieActivite: [{ libelle: "22/09", valeur: 3 }],
  pipeline: [{ id: "leads", libelle: "Leads", valeur: 42 }],
  chantiersParPhase: [{ id: "elevation", libelle: "Élévation", valeur: 2 }],
};

describe("schémas admin — session", () => {
  it("accepte une session conforme", () => {
    expect(schemaSession.safeParse(sessionValide).success).toBe(true);
  });

  it("refuse un rôle hors catalogue", () => {
    const corrompu = {
      ...sessionValide,
      utilisateur: { ...sessionValide.utilisateur, role: "SUPERVISEUR" },
    };
    expect(schemaSession.safeParse(corrompu).success).toBe(false);
  });

  it("refuse une session sans permissions", () => {
    expect(schemaSession.safeParse({ utilisateur: sessionValide.utilisateur }).success).toBe(false);
  });

  it("refuse une date de connexion illisible", () => {
    const corrompu = {
      ...sessionValide,
      utilisateur: { ...sessionValide.utilisateur, derniereConnexion: "hier" },
    };
    expect(schemaSession.safeParse(corrompu).success).toBe(false);
  });
});

describe("schémas admin — séries du tableau de bord", () => {
  it("accepte un tableau de bord avec ses trois séries", () => {
    expect(schemaTableauDeBord.safeParse(dashboardValide).success).toBe(true);
  });

  it("refuse une série d'activité plus longue que douze points", () => {
    const serie = Array.from({ length: 13 }, (_, index) => ({ libelle: `S${index}`, valeur: 1 }));
    expect(
      schemaTableauDeBord.safeParse({ ...dashboardValide, serieActivite: serie }).success
    ).toBe(false);
  });

  it("refuse une valeur de série négative ou fractionnaire", () => {
    // Un graphique ne peut pas dessiner un pourcentage d'affaire négatif : la
    // faute est au serveur, et elle doit être vue ici plutôt qu'à l'échelle.
    expect(
      schemaTableauDeBord.safeParse({
        ...dashboardValide,
        pipeline: [{ id: "devis", libelle: "Devis", valeur: -2 }],
      }).success
    ).toBe(false);
    expect(
      schemaTableauDeBord.safeParse({
        ...dashboardValide,
        pipeline: [{ id: "devis", libelle: "Devis", valeur: 1.5 }],
      }).success
    ).toBe(false);
  });

  it("refuse une répartition sans identifiant stable", () => {
    expect(
      schemaTableauDeBord.safeParse({
        ...dashboardValide,
        chantiersParPhase: [{ libelle: "Finitions", valeur: 1 }],
      }).success
    ).toBe(false);
  });
});

describe("schémas admin — tableau de bord", () => {
  it("accepte un tableau de bord conforme", () => {
    expect(schemaTableauDeBord.safeParse(dashboardValide).success).toBe(true);
  });

  it("refuse un compteur négatif ou fractionnaire", () => {
    expect(
      schemaTableauDeBord.safeParse({
        ...dashboardValide,
        compteurs: { ...dashboardValide.compteurs, leadsNouveaux: -1 },
      }).success
    ).toBe(false);
    expect(
      schemaTableauDeBord.safeParse({
        ...dashboardValide,
        compteurs: { ...dashboardValide.compteurs, leadsNouveaux: 2.5 },
      }).success
    ).toBe(false);
  });

  it("refuse un statut de publication hors catalogue", () => {
    const section = { ...dashboardValide.sectionsModifiees[0]!, statut: "EN_LIGNE" };
    expect(
      schemaTableauDeBord.safeParse({ ...dashboardValide, sectionsModifiees: [section] }).success
    ).toBe(false);
  });

  it("refuse une action d'audit hors du catalogue fermé du cahier §37", () => {
    const activite = { ...dashboardValide.activite[0]!, action: "TWEET" };
    expect(
      schemaTableauDeBord.safeParse({ ...dashboardValide, activite: [activite] }).success
    ).toBe(false);
  });

  it("refuse une alerte sans niveau", () => {
    // On retire une valeur réellement présente : le test porte bien sur une
    // absence, pas sur un champ déjà vide dans la fixture.
    const { niveau: niveauRetire, ...alerteSansNiveau } = dashboardValide.alertes[0]!;
    expect(niveauRetire).toBeDefined();
    expect(
      schemaTableauDeBord.safeParse({ ...dashboardValide, alertes: [alerteSansNiveau] }).success
    ).toBe(false);
  });

  it("accepte des listes vides : l'état vide est un état légitime", () => {
    const vide: TableauDeBord = {
      ...dashboardValide,
      aTraiter: [],
      sectionsModifiees: [],
      publicationsRecentes: [],
      alertes: [],
      activite: [],
    };
    expect(schemaTableauDeBord.safeParse(vide).success).toBe(true);
  });
});

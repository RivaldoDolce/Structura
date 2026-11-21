import type { Lead } from "@/schemas/leads";

/**
 * Leads de démonstration.
 *
 * Six leads : un nouveau, deux qualifiés, un en cours, un converti, un perdu.
 * Les sources sont variées (formulaire, WhatsApp, appel, email) pour montrer
 * la diversité des canaux d'acquisition.
 */

const ID = {
  diaw: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0c01",
  sarl: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0c02",
  btpt: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0c03",
  snrl: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0c04",
  eurl: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0c05",
  sasu: "3c2b1a0f-9e8d-4c7b-a6f5-4e3d2c1b0c06",
} as const;

function lead(fiche: Lead): Lead {
  return fiche;
}

export const LEADS_DEMO: readonly Lead[] = [
  lead({
    id: ID.diaw,
    reference: "LD-2026-001",
    nom: "M. Diaw Bâtiment",
    source: "FORMULAIRE",
    statut: "NOUVEAU",
    telephone: "+221 77 123 45 67",
    email: "diaw@exemple.sn",
    ville: "Dakar",
    budget: 15_000_000,
    besoin: "Construction villa R+1",
    score: 45,
    assigne: "Chef de projet A",
    derniereActivite: "2026-10-20T09:00:00.000Z",
    creeLe: "2026-10-12T08:00:00.000Z",
    misAJourLe: "2026-10-20T09:00:00.000Z",
  }),
  lead({
    id: ID.sarl,
    reference: "LD-2026-002",
    nom: "SARL Construction",
    source: "WHATSAPP",
    statut: "QUALIFIE",
    telephone: "+221 77 987 65 43",
    email: "contact@sarl-construction.sn",
    ville: "Douala",
    budget: 45_000_000,
    besoin: "Immeuble R+4 vingt logements",
    score: 80,
    assigne: "Chef de projet B",
    derniereActivite: "2026-10-22T09:00:00.000Z",
    creeLe: "2026-10-15T08:00:00.000Z",
    misAJourLe: "2026-10-22T09:00:00.000Z",
  }),
  lead({
    id: ID.btpt,
    reference: "LD-2026-003",
    nom: "Entreprise BTP",
    source: "APPEL",
    statut: "PERDU",
    telephone: "+221 77 555 12 34",
    email: null,
    ville: "Yaoundé",
    budget: 8_000_000,
    besoin: "Rénovation façade",
    score: 20,
    assigne: null,
    derniereActivite: "2026-10-18T09:00:00.000Z",
    creeLe: "2026-10-10T08:00:00.000Z",
    misAJourLe: "2026-10-18T09:00:00.000Z",
  }),
  lead({
    id: ID.snrl,
    reference: "LD-2026-004",
    nom: "SNRL Immobilier",
    source: "EMAIL",
    statut: "EN_COURS",
    telephone: "+221 77 222 33 44",
    email: "promo@snrl.sn",
    ville: "Saly",
    budget: 120_000_000,
    besoin: "Résidence de 30 villas",
    score: 65,
    assigne: "Chef de projet C",
    derniereActivite: "2026-10-21T14:00:00.000Z",
    creeLe: "2026-10-18T08:00:00.000Z",
    misAJourLe: "2026-10-21T14:00:00.000Z",
  }),
  lead({
    id: ID.eurl,
    reference: "LD-2026-005",
    nom: "EURL Batir",
    source: "FORMULAIRE",
    statut: "CONVERTI",
    telephone: "+221 77 777 88 99",
    email: "dev@batir.sn",
    ville: "Thiès",
    budget: 65_000_000,
    besoin: "Duplex jumelé clé en main",
    score: 90,
    assigne: "Chef de projet B",
    derniereActivite: "2026-10-19T11:00:00.000Z",
    creeLe: "2026-10-05T08:00:00.000Z",
    misAJourLe: "2026-10-19T11:00:00.000Z",
  }),
  lead({
    id: ID.sasu,
    reference: "LD-2026-006",
    nom: "SASU Déco",
    source: "WHATSAPP",
    statut: "NOUVEAU",
    telephone: "+221 77 111 22 33",
    email: "deco@sasu.sn",
    ville: "Mbour",
    budget: 3_000_000,
    besoin: "Aménagement intérieur",
    score: 35,
    assigne: null,
    derniereActivite: "2026-10-23T08:00:00.000Z",
    creeLe: "2026-10-23T08:00:00.000Z",
    misAJourLe: "2026-10-23T08:00:00.000Z",
  }),
];

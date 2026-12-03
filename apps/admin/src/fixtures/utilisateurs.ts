/**
 * Annuaire de démonstration du back-office.
 *
 * Les dates racontent une histoire plausible : un compte d'amorçage, deux
 * administrateurs, deux chefs de projet, des clients dont un invité et un
 * révoqué. Samuel Talla est le **seul** super administrateur de la plateforme —
 * c'est aussi le compte de session : l'opérateur qui ouvre le back-office voit
 * donc l'intégralité des actions disponibles.
 *
 * `SUPER_ADMIN` ne se propose jamais dans l'interface (voir
 * `domaine/utilisateurs.ts`) : il ne se transmet pas par un menu déroulant.
 */

import { UTILISATEUR_DEMO } from "./session";

import type { UtilisateurGestion } from "@/schemas/utilisateurs";

export const UTILISATEURS_DEMO: readonly UtilisateurGestion[] = [
  {
    id: UTILISATEUR_DEMO.id,
    prenom: UTILISATEUR_DEMO.prenom,
    nom: UTILISATEUR_DEMO.nom,
    email: UTILISATEUR_DEMO.email,
    telephone: "+237699123456",
    pays: "Cameroun",
    role: "SUPER_ADMIN",
    statut: "ACTIF",
    emailVerifieLe: "2025-11-04T09:20:00.000Z",
    derniereConnexion: UTILISATEUR_DEMO.derniereConnexion,
    creeLe: "2025-11-03T08:00:00.000Z",
    misAJourLe: "2026-09-20T14:10:00.000Z",
    supprimeLe: null,
  },
  {
    id: "b1c2d3e4-1111-4a5b-8c9d-000000000001",
    prenom: "Nadine",
    nom: "Fotso",
    email: "nadine.fotso@structura.cm",
    // Redescendue administratrice : le sommet de la hiérarchie reste unique.
    telephone: "+237655001122",
    pays: "Cameroun",
    role: "ADMIN",
    statut: "ACTIF",
    emailVerifieLe: "2025-09-15T10:00:00.000Z",
    derniereConnexion: "2026-09-27T16:45:00.000Z",
    creeLe: "2025-09-14T07:30:00.000Z",
    misAJourLe: "2026-09-27T16:45:00.000Z",
    supprimeLe: null,
  },
  {
    id: "b1c2d3e4-2222-4a5b-8c9d-000000000002",
    prenom: "Claude",
    nom: "Ndzana",
    email: "claude.ndzana@structura.cm",
    telephone: "+237677334455",
    pays: "Cameroun",
    role: "ADMIN",
    statut: "ACTIF",
    emailVerifieLe: "2025-10-02T11:15:00.000Z",
    derniereConnexion: "2026-09-26T08:05:00.000Z",
    creeLe: "2025-10-01T09:00:00.000Z",
    misAJourLe: "2026-09-26T08:05:00.000Z",
    supprimeLe: null,
  },
  {
    id: "b1c2d3e4-3333-4a5b-8c9d-000000000003",
    prenom: "Marie",
    nom: "Tchoumi",
    email: "marie.tchoumi@structura.cm",
    telephone: "+237690112233",
    pays: "Cameroun",
    role: "CHEF_DE_PROJET",
    statut: "ACTIF",
    emailVerifieLe: "2025-12-05T13:40:00.000Z",
    derniereConnexion: "2026-09-25T17:30:00.000Z",
    creeLe: "2025-12-04T10:20:00.000Z",
    misAJourLe: "2026-09-25T17:30:00.000Z",
    supprimeLe: null,
  },
  {
    id: "b1c2d3e4-4444-4a5b-8c9d-000000000004",
    prenom: "Jean",
    nom: "Mbarga",
    email: "jean.mbarga@structura.cm",
    telephone: "+237699887766",
    pays: "Cameroun",
    role: "CHEF_DE_PROJET",
    statut: "ACTIF",
    emailVerifieLe: "2026-01-18T09:10:00.000Z",
    derniereConnexion: "2026-09-24T11:20:00.000Z",
    creeLe: "2026-01-17T15:00:00.000Z",
    misAJourLe: "2026-09-24T11:20:00.000Z",
    supprimeLe: null,
  },
  {
    id: "b1c2d3e4-5555-4a5b-8c9d-000000000005",
    prenom: "Sylvia",
    nom: "Ewane",
    email: "sylvia.ewane@example.cm",
    telephone: "+237671445566",
    pays: "Cameroun",
    role: "CLIENT",
    statut: "ACTIF",
    emailVerifieLe: "2026-03-09T12:00:00.000Z",
    derniereConnexion: "2026-09-21T09:35:00.000Z",
    creeLe: "2026-03-08T18:45:00.000Z",
    misAJourLe: "2026-09-21T09:35:00.000Z",
    supprimeLe: null,
  },
  {
    id: "b1c2d3e4-6666-4a5b-8c9d-000000000006",
    prenom: "Boris",
    nom: "Atangana",
    email: "boris.atangana@example.cm",
    telephone: "+237698221100",
    pays: "Cameroun",
    role: "CLIENT",
    statut: "INVITE",
    emailVerifieLe: null,
    derniereConnexion: null,
    creeLe: "2026-09-10T08:25:00.000Z",
    misAJourLe: "2026-09-10T08:25:00.000Z",
    supprimeLe: null,
  },
  {
    id: "b1c2d3e4-7777-4a5b-8c9d-000000000007",
    prenom: "Georges",
    nom: "Essomba",
    email: "georges.essomba@example.cm",
    telephone: null,
    pays: "Cameroun",
    role: "CLIENT",
    statut: "REVOQUE",
    emailVerifieLe: "2025-12-10T10:30:00.000Z",
    derniereConnexion: "2026-05-18T14:00:00.000Z",
    creeLe: "2025-12-09T09:15:00.000Z",
    misAJourLe: "2026-06-30T07:50:00.000Z",
    supprimeLe: "2026-06-30T07:50:00.000Z",
  },
];

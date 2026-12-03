import type { Commande, LigneAuditCommerce, Paiement } from "@/schemas/commerce";

/**
 * Jeu de démonstration des commandes et paiements (cahier §26).
 *
 * Les montants payés sont exactement la somme des paiements en succès de
 * chaque commande, et les statuts respectent les invariants du domaine. Le
 * dépôt vérifie cette cohérence au chargement : une fixture qui raconte une
 * autre histoire que ses paiements doit faire échouer les tests, pas produire
 * un écran crédible et faux.
 */

const ID = {
  commande001: "ad1f2b3c-0001-4a5b-8c9d-000000000001",
  commande002: "ad1f2b3c-0002-4a5b-8c9d-000000000002",
  commande003: "ad1f2b3c-0003-4a5b-8c9d-000000000003",
  commande004: "ad1f2b3c-0004-4a5b-8c9d-000000000004",
  commande005: "ad1f2b3c-0005-4a5b-8c9d-000000000005",
  commande006: "ad1f2b3c-0006-4a5b-8c9d-000000000006",
  paiement001: "be2f3c4d-0001-4b6c-9d0e-000000000001",
  paiement002: "be2f3c4d-0002-4b6c-9d0e-000000000002",
  paiement003: "be2f3c4d-0003-4b6c-9d0e-000000000003",
  paiement004: "be2f3c4d-0004-4b6c-9d0e-000000000004",
  paiement005: "be2f3c4d-0005-4b6c-9d0e-000000000005",
  paiement006: "be2f3c4d-0006-4b6c-9d0e-000000000006",
  paiement007: "be2f3c4d-0007-4b6c-9d0e-000000000007",
  audit001: "cf3a4d5e-0001-4c7d-8e1f-000000000001",
  audit002: "cf3a4d5e-0002-4c7d-8e1f-000000000002",
  audit003: "cf3a4d5e-0003-4c7d-8e1f-000000000003",
  audit004: "cf3a4d5e-0004-4c7d-8e1f-000000000004",
  audit005: "cf3a4d5e-0005-4c7d-8e1f-000000000005",
  audit006: "cf3a4d5e-0006-4c7d-8e1f-000000000006",
  audit007: "cf3a4d5e-0007-4c7d-8e1f-000000000007",
  audit008: "cf3a4d5e-0008-4c7d-8e1f-000000000008",
  audit009: "cf3a4d5e-0009-4c7d-8e1f-000000000009",
  audit010: "cf3a4d5e-0010-4c7d-8e1f-000000000010",
  audit011: "cf3a4d5e-0011-4c7d-8e1f-000000000011",
} as const;

function audit(
  id: string,
  action: LigneAuditCommerce["action"],
  avant: string,
  apres: string,
  horodatage: string,
  motif: string | null = null
): LigneAuditCommerce {
  return {
    id,
    action,
    acteur: "Samuel Talla",
    motif,
    avant,
    apres,
    horodatage,
  };
}

export const COMMANDES_DEMO: readonly Commande[] = [
  {
    id: ID.commande001,
    reference: "CMD-2026-001",
    clientNom: "M. Diaw Bâtiment",
    clientEmail: "diaw@exemple.sn",
    type: "PLAN",
    referenceArticle: "PR-2026-014",
    montantTotalFcfa: 350_000,
    montantPayeFcfa: 350_000,
    statut: "PAYE",
    factureNumero: "FAC-2026-001",
    factureUrl: "https://structura.example/factures/FAC-2026-001.pdf",
    notes: "Plan villa R+1, livraison par email.",
    audit: [
      audit(
        ID.audit001,
        "PAIEMENT_RECONCILIE",
        "EN_ATTENTE",
        "SUCCES",
        "2026-10-21T09:15:00.000Z",
        "Encaissement confirmé par CinetPay."
      ),
      audit(
        ID.audit002,
        "COMMANDE_PAYEE",
        "EN_ATTENTE",
        "PAYE",
        "2026-10-21T09:15:00.000Z"
      ),
    ],
    creeLe: "2026-10-20T08:00:00.000Z",
    misAJourLe: "2026-10-21T09:15:00.000Z",
  },
  {
    id: ID.commande002,
    reference: "CMD-2026-002",
    clientNom: "SARL Construction",
    clientEmail: "contact@sarl-construction.sn",
    type: "MEUBLE",
    referenceArticle: "MEUBLE-008",
    montantTotalFcfa: 1_250_000,
    montantPayeFcfa: 500_000,
    statut: "EN_ATTENTE",
    factureNumero: null,
    factureUrl: null,
    notes: "Acompte de 40 % à la commande, solde à la livraison.",
    audit: [
      audit(
        ID.audit003,
        "PAIEMENT_RECONCILIE",
        "EN_ATTENTE",
        "SUCCES",
        "2026-10-22T14:30:00.000Z",
        "Acompte de 500 000 FCFA vérifié sur le compte marchand."
      ),
    ],
    creeLe: "2026-10-21T10:00:00.000Z",
    misAJourLe: "2026-10-22T14:30:00.000Z",
  },
  {
    id: ID.commande003,
    reference: "CMD-2026-003",
    clientNom: "SNRL Immobilier",
    clientEmail: "promo@snrl.sn",
    type: "ACCOMPTE_CHANTIER",
    referenceArticle: null,
    montantTotalFcfa: 15_000_000,
    montantPayeFcfa: 0,
    statut: "ANNULE",
    factureNumero: null,
    factureUrl: null,
    notes: "Acompte de démarrage du chantier de 30 villas.",
    audit: [
      audit(
        ID.audit004,
        "PAIEMENT_ECHOUE",
        "EN_ATTENTE",
        "ECHEC",
        "2026-10-18T11:05:00.000Z",
        "Échec confirmé par le prestataire : fonds insuffisants."
      ),
      audit(
        ID.audit005,
        "COMMANDE_ANNULEE",
        "EN_ATTENTE",
        "ANNULE",
        "2026-10-18T11:20:00.000Z",
        "Le client a renoncé après l’échec du paiement."
      ),
    ],
    creeLe: "2026-10-17T09:00:00.000Z",
    misAJourLe: "2026-10-18T11:20:00.000Z",
  },
  {
    id: ID.commande004,
    reference: "CMD-2026-004",
    clientNom: "EURL Batir",
    clientEmail: "dev@batir.sn",
    type: "PLAN",
    referenceArticle: "PR-2026-021",
    montantTotalFcfa: 450_000,
    montantPayeFcfa: 450_000,
    statut: "LIVRE",
    factureNumero: "FAC-2026-004",
    factureUrl: "https://structura.example/factures/FAC-2026-004.pdf",
    notes: "Plan duplex jumelé, dossier complet remis.",
    audit: [
      audit(
        ID.audit006,
        "PAIEMENT_RECONCILIE",
        "EN_ATTENTE",
        "SUCCES",
        "2026-10-16T10:10:00.000Z",
        "Paiement mobile money confirmé."
      ),
      audit(
        ID.audit007,
        "COMMANDE_PAYEE",
        "EN_ATTENTE",
        "PAYE",
        "2026-10-16T10:10:00.000Z"
      ),
      audit(
        ID.audit008,
        "COMMANDE_LIVREE",
        "PAYE",
        "LIVRE",
        "2026-10-16T16:40:00.000Z"
      ),
    ],
    creeLe: "2026-10-15T08:00:00.000Z",
    misAJourLe: "2026-10-16T16:40:00.000Z",
  },
  {
    id: ID.commande005,
    reference: "CMD-2026-005",
    clientNom: "SASU Déco",
    clientEmail: "deco@sasu.sn",
    type: "MEUBLE",
    referenceArticle: "MEUBLE-012",
    montantTotalFcfa: 2_000_000,
    montantPayeFcfa: 0,
    statut: "REMBOURSE",
    factureNumero: "FAC-2026-005",
    factureUrl: "https://structura.example/factures/FAC-2026-005.pdf",
    notes: "Commande annulée avant fabrication, remboursement intégral.",
    audit: [
      audit(
        ID.audit009,
        "PAIEMENT_RECONCILIE",
        "EN_ATTENTE",
        "SUCCES",
        "2026-10-10T09:00:00.000Z",
        "Paiement Orange Money confirmé."
      ),
      audit(
        ID.audit010,
        "COMMANDE_PAYEE",
        "EN_ATTENTE",
        "PAYE",
        "2026-10-10T09:00:00.000Z"
      ),
      audit(
        ID.audit011,
        "PAIEMENT_REMBOURSE",
        "SUCCES",
        "REMBOURSE",
        "2026-10-12T15:30:00.000Z",
        "Remboursement intégral demandé avant lancement en atelier."
      ),
    ],
    creeLe: "2026-10-09T08:00:00.000Z",
    misAJourLe: "2026-10-12T15:30:00.000Z",
  },
  {
    id: ID.commande006,
    reference: "CMD-2026-006",
    clientNom: "M. Nkodo",
    clientEmail: "nkodo@exemple.cm",
    type: "PLAN",
    referenceArticle: "PR-2026-030",
    montantTotalFcfa: 275_000,
    montantPayeFcfa: 0,
    statut: "EN_ATTENTE",
    factureNumero: null,
    factureUrl: null,
    notes: "Paiement carte initié, en attente de confirmation.",
    audit: [],
    creeLe: "2026-10-24T07:45:00.000Z",
    misAJourLe: "2026-10-24T07:45:00.000Z",
  },
];

export const PAIEMENTS_DEMO: readonly Paiement[] = [
  {
    id: ID.paiement001,
    commandeId: ID.commande001,
    commandeReference: "CMD-2026-001",
    clientNom: "M. Diaw Bâtiment",
    referenceCinetpay: "CINET-2026-001",
    montantFcfa: 350_000,
    moyen: "MTN_MOMO",
    statut: "SUCCES",
    preuveUrl: "https://cinetpay.example/preuves/CINET-2026-001.pdf",
    recuLe: "2026-10-21T09:15:00.000Z",
  },
  {
    id: ID.paiement002,
    commandeId: ID.commande002,
    commandeReference: "CMD-2026-002",
    clientNom: "SARL Construction",
    referenceCinetpay: "CINET-2026-002",
    montantFcfa: 500_000,
    moyen: "ORANGE_MONEY",
    statut: "SUCCES",
    preuveUrl: "https://cinetpay.example/preuves/CINET-2026-002.pdf",
    recuLe: "2026-10-22T14:30:00.000Z",
  },
  {
    id: ID.paiement003,
    commandeId: ID.commande002,
    commandeReference: "CMD-2026-002",
    clientNom: "SARL Construction",
    referenceCinetpay: "CINET-2026-003",
    montantFcfa: 750_000,
    moyen: "MTN_MOMO",
    statut: "EN_ATTENTE",
    preuveUrl: null,
    recuLe: "2026-10-22T14:35:00.000Z",
  },
  {
    id: ID.paiement004,
    commandeId: ID.commande003,
    commandeReference: "CMD-2026-003",
    clientNom: "SNRL Immobilier",
    referenceCinetpay: "CINET-2026-004",
    montantFcfa: 15_000_000,
    moyen: "CARTE_BANCAIRE",
    statut: "ECHEC",
    preuveUrl: null,
    recuLe: "2026-10-18T11:05:00.000Z",
  },
  {
    id: ID.paiement005,
    commandeId: ID.commande004,
    commandeReference: "CMD-2026-004",
    clientNom: "EURL Batir",
    referenceCinetpay: "CINET-2026-005",
    montantFcfa: 450_000,
    moyen: "MTN_MOMO",
    statut: "SUCCES",
    preuveUrl: "https://cinetpay.example/preuves/CINET-2026-005.pdf",
    recuLe: "2026-10-16T10:10:00.000Z",
  },
  {
    id: ID.paiement006,
    commandeId: ID.commande005,
    commandeReference: "CMD-2026-005",
    clientNom: "SASU Déco",
    referenceCinetpay: "CINET-2026-006",
    montantFcfa: 2_000_000,
    moyen: "ORANGE_MONEY",
    statut: "REMBOURSE",
    preuveUrl: "https://cinetpay.example/preuves/CINET-2026-006.pdf",
    recuLe: "2026-10-10T09:00:00.000Z",
  },
  {
    id: ID.paiement007,
    commandeId: ID.commande006,
    commandeReference: "CMD-2026-006",
    clientNom: "M. Nkodo",
    referenceCinetpay: "CINET-2026-007",
    montantFcfa: 275_000,
    moyen: "CARTE_BANCAIRE",
    statut: "EN_ATTENTE",
    preuveUrl: null,
    recuLe: "2026-10-24T07:45:00.000Z",
  },
];

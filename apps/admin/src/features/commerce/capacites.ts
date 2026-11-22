import { peut } from "@contracts/permissions";

import type { RoleKey } from "@contracts/roles";

/**
 * Capacités du module Commerce.
 *
 * Lire une commande, faire avancer son statut, réconcilier un encaissement et
 * rembourser sont quatre droits distincts. Les regrouper sous un seul
 * « commerce.manage » rendrait impossible le retrait du remboursement à un
 * opérateur qui doit pourtant traiter les livraisons.
 */
export interface CapacitesCommerce {
  lireCommandes: boolean;
  lirePaiements: boolean;
  gererCommandes: boolean;
  reconcilierPaiements: boolean;
  rembourserPaiements: boolean;
}

export function capacitesCommerce(role: RoleKey): CapacitesCommerce {
  return {
    lireCommandes: peut(role, "commandes.read"),
    lirePaiements: peut(role, "paiements.read"),
    gererCommandes: peut(role, "commandes.update"),
    reconcilierPaiements: peut(role, "paiements.reconcile"),
    rembourserPaiements: peut(role, "paiements.refund"),
  };
}

/** Vrai si le rôle peut ouvrir au moins un des deux écrans. */
export function auMoinsUneLecture(capacites: CapacitesCommerce): boolean {
  return capacites.lireCommandes || capacites.lirePaiements;
}

/** Vrai si une ligne de commande peut porter une action de statut. */
export function actionsCommandePossibles(capacites: CapacitesCommerce): boolean {
  return capacites.gererCommandes;
}

/** Vrai si une ligne de paiement peut porter une action. */
export function actionsPaiementPossibles(capacites: CapacitesCommerce): boolean {
  return capacites.reconcilierPaiements || capacites.rembourserPaiements;
}

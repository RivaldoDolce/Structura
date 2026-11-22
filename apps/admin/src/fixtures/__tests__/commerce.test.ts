import { describe, expect, it } from "vitest";

import { TABLEAU_DE_BORD } from "@/fixtures/tableau-de-bord";
import {
  COMMANDES_DEMO,
  PAIEMENTS_DEMO,
} from "@/fixtures/commerce";
import { STATUTS_COMMANDE, STATUTS_PAIEMENT } from "@/domaine/commerce";

/**
 * Les fixtures servent la démonstration et les tests d’intégration. Elles
 * doivent couvrir tous les statuts et rester d’accord avec le compteur du
 * tableau de bord : un jeu de données qui annonce deux commandes en attente
 * tout en en montrant quatre ferait douter de l’écran, pas de la fixture.
 */
describe("fixtures commerce", () => {
  it("couvre tous les statuts de commande et de paiement", () => {
    for (const statut of STATUTS_COMMANDE) {
      expect(
        COMMANDES_DEMO.some((commande) => commande.statut === statut),
        `statut de commande absent : ${statut}`
      ).toBe(true);
    }
    for (const statut of STATUTS_PAIEMENT) {
      expect(
        PAIEMENTS_DEMO.some((paiement) => paiement.statut === statut),
        `statut de paiement absent : ${statut}`
      ).toBe(true);
    }
  });

  it("reste d’accord avec le compteur de commandes en attente", () => {
    const enAttente = COMMANDES_DEMO.filter(
      (commande) => commande.statut === "EN_ATTENTE"
    );

    expect(TABLEAU_DE_BORD.compteurs.commandesEnAttente).toBe(enAttente.length);
  });

  it("rattache chaque paiement à une commande existante", () => {
    const references = new Set(COMMANDES_DEMO.map((commande) => commande.reference));

    for (const paiement of PAIEMENTS_DEMO) {
      expect(references.has(paiement.commandeReference)).toBe(true);
    }
  });
});

import {
  ajouterLigneAudit,
  montantPayeDepuisPaiements,
  raisonRefusEchecPaiement,
  raisonRefusReconciliation,
  raisonRefusRemboursement,
  raisonRefusTransitionCommande,
  statutCommandeApresEncaissement,
  trierCommandes,
  trierPaiements,
} from "@/domaine/commerce";
import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";

import { schemaIdentifiant } from "@/schemas/base";
import {
  schemaCommande,
  schemaPaiement,
  schemaSaisieMotif,
} from "@/schemas/commerce";

import { ErreurRepository } from "./erreur-repository";

import type { ActionAuditCommerce, StatutCommande } from "@/domaine/commerce";
import type {
  Commande,
  LigneAuditCommerce,
  Paiement,
  ResultatPaiement,
} from "@/schemas/commerce";

/**
 * Magasin en mémoire des commandes et des paiements (cahier §26).
 *
 * Il reproduit le futur service : validation à la frontière, invariants de
 * montants, transitions fermées et journal d’audit. Il ne crée ni commande ni
 * paiement — ces objets viennent du tunnel public et de CinetPay — et ne
 * modifie jamais un montant à la main : `montantPayeFcfa` est recalculé depuis
 * les paiements en succès.
 *
 * L’acteur du journal vient du dépôt, comme il viendra de la session serveur
 * en Phase 6. L’écran ne peut donc pas signer une action à la place d’un autre
 * opérateur.
 */
export interface OptionsCommerceEnMemoire {
  /** Nom affiché de l’opérateur qui déclenche les transitions. */
  acteur: string;
}

export class CommerceEnMemoire {
  private readonly commandes: Commande[];
  private readonly paiements: Paiement[];
  private readonly acteur: string;

  constructor(
    commandes: readonly Commande[],
    paiements: readonly Paiement[],
    options: OptionsCommerceEnMemoire
  ) {
    this.commandes = commandes.map((commande) => schemaCommande.parse(commande));
    this.paiements = paiements.map((paiement) => schemaPaiement.parse(paiement));
    this.acteur = options.acteur.trim();

    if (this.acteur.length === 0) {
      throw new ErreurRepository(
        "INTERNAL",
        "Le journal commercial exige un acteur identifié."
      );
    }

    this.verifierCoherence();
  }

  /** Commandes triées : dernière modification d’abord. */
  async listerCommandes(): Promise<Commande[]> {
    return copier(trierCommandes(this.commandes));
  }

  /** Paiements triés : plus récent d’abord. */
  async listerPaiements(): Promise<Paiement[]> {
    return copier(trierPaiements(this.paiements));
  }

  /**
   * Marque une commande payée.
   *
   * Utile lorsqu’un webhook a encaissé sans synchroniser le statut : le dépôt
   * vérifie que le montant est réellement couvert, puis inscrit la transition.
   */
  async marquerPayee(id: unknown): Promise<Commande> {
    const commande = this.trouverCommande(id);
    const montantPaye = this.montantEncaisse(commande.id);
    const refus = raisonRefusTransitionCommande(
      { ...commande, montantPayeFcfa: montantPaye },
      "PAYE"
    );
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const changee = this.ecrireCommande(
      commande,
      { statut: "PAYE", montantPayeFcfa: montantPaye },
      "COMMANDE_PAYEE",
      null,
      commande.statut,
      "PAYE"
    );
    return copier(changee);
  }

  /** Marque une commande payée comme livrée. */
  async livrer(id: unknown): Promise<Commande> {
    const commande = this.trouverCommande(id);
    const refus = raisonRefusTransitionCommande(commande, "LIVRE");
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const changee = this.ecrireCommande(
      commande,
      { statut: "LIVRE" },
      "COMMANDE_LIVREE",
      null,
      commande.statut,
      "LIVRE"
    );
    return copier(changee);
  }

  /** Annule une commande qui n’a encore rien encaissé. */
  async annuler(id: unknown, saisie: unknown): Promise<Commande> {
    const motif = this.lireMotif(saisie);
    const commande = this.trouverCommande(id);
    const refus = raisonRefusTransitionCommande(commande, "ANNULE");
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const changee = this.ecrireCommande(
      commande,
      { statut: "ANNULE" },
      "COMMANDE_ANNULEE",
      motif,
      commande.statut,
      "ANNULE"
    );
    return copier(changee);
  }

  /**
   * Réconcilie un paiement en attente avec la preuve CinetPay.
   *
   * Le paiement passe en succès, la commande recalcule son montant encaissé et
   * bascule en `PAYE` si le total est couvert. Les deux écritures sont
   * préparées puis validées ensemble : aucune ne peut réussir seule.
   */
  async reconcilierPaiement(id: unknown, saisie: unknown): Promise<ResultatPaiement> {
    const motif = this.lireMotif(saisie);
    const paiement = this.trouverPaiement(id);
    const commande = this.trouverCommande(paiement.commandeId);
    const paiements = this.paiementsDe(commande.id);
    const refus = raisonRefusReconciliation(commande, paiement, paiements);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const maintenant = new Date().toISOString();
    const paiementChange = schemaPaiement.parse({
      ...paiement,
      statut: "SUCCES",
      recuLe: maintenant,
    } satisfies Paiement);

    const apres = this.paiementsDe(commande.id).map((candidat) =>
      candidat.id === paiement.id ? paiementChange : candidat
    );
    const montantPaye = montantPayeDepuisPaiements(apres);
    const statut = statutCommandeApresEncaissement(commande, montantPaye);

    const commandeChangee = schemaCommande.parse({
      ...commande,
      montantPayeFcfa: montantPaye,
      statut,
      audit: ajouterLigneAudit(
        commande.audit,
        this.ligneAudit(
          "PAIEMENT_RECONCILIE",
          motif,
          paiement.statut,
          "SUCCES",
          maintenant
        )
      ),
      misAJourLe: maintenant,
    } satisfies Commande);

    this.remplacerPaiement(paiementChange);
    this.remplacerCommande(commandeChangee);

    return copier({ commande: commandeChangee, paiement: paiementChange });
  }

  /** Déclare qu’un paiement en attente a échoué chez le prestataire. */
  async declarerPaiementEchoue(
    id: unknown,
    saisie: unknown
  ): Promise<ResultatPaiement> {
    const motif = this.lireMotif(saisie);
    const paiement = this.trouverPaiement(id);
    const commande = this.trouverCommande(paiement.commandeId);
    const refus = raisonRefusEchecPaiement(paiement);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const maintenant = new Date().toISOString();
    const paiementChange = schemaPaiement.parse({
      ...paiement,
      statut: "ECHEC",
    } satisfies Paiement);

    const commandeChangee = schemaCommande.parse({
      ...commande,
      audit: ajouterLigneAudit(
        commande.audit,
        this.ligneAudit(
          "PAIEMENT_ECHOUE",
          motif,
          paiement.statut,
          "ECHEC",
          maintenant
        )
      ),
      misAJourLe: maintenant,
    } satisfies Commande);

    this.remplacerPaiement(paiementChange);
    this.remplacerCommande(commandeChangee);

    return copier({ commande: commandeChangee, paiement: paiementChange });
  }

  /**
   * Rembourse intégralement le paiement d’une commande payée, non livrée.
   *
   * Le paiement passe en `REMBOURSE`, la commande n’a plus d’encaissement net
   * et passe en `REMBOURSE`. Un remboursement partiel est refusé par le
   * domaine : il demanderait une règle comptable absente de ce lot.
   */
  async rembourserPaiement(
    id: unknown,
    saisie: unknown
  ): Promise<ResultatPaiement> {
    const motif = this.lireMotif(saisie);
    const paiement = this.trouverPaiement(id);
    const commande = this.trouverCommande(paiement.commandeId);
    const paiements = this.paiementsDe(commande.id);
    const refus = raisonRefusRemboursement(commande, paiement, paiements);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const maintenant = new Date().toISOString();
    const paiementChange = schemaPaiement.parse({
      ...paiement,
      statut: "REMBOURSE",
    } satisfies Paiement);

    const commandeChangee = schemaCommande.parse({
      ...commande,
      montantPayeFcfa: 0,
      statut: "REMBOURSE",
      audit: ajouterLigneAudit(
        commande.audit,
        this.ligneAudit(
          "PAIEMENT_REMBOURSE",
          motif,
          paiement.statut,
          "REMBOURSE",
          maintenant
        )
      ),
      misAJourLe: maintenant,
    } satisfies Commande);

    this.remplacerPaiement(paiementChange);
    this.remplacerCommande(commandeChangee);

    return copier({ commande: commandeChangee, paiement: paiementChange });
  }

  /** Somme réellement encaissée par une commande. */
  private montantEncaisse(commandeId: string): number {
    return montantPayeDepuisPaiements(this.paiementsDe(commandeId));
  }

  /** Paiements d’une commande, dans leur ordre de réception. */
  private paiementsDe(commandeId: string): Paiement[] {
    return this.paiements.filter((paiement) => paiement.commandeId === commandeId);
  }

  /**
   * Réécrit une commande et ajoute sa ligne d’audit.
   *
   * Toute transition passe par ici : il n’existe pas de chemin qui modifie un
   * statut sans laisser de trace.
   */
  private ecrireCommande(
    commande: Commande,
    champs: Partial<Pick<Commande, "statut" | "montantPayeFcfa">>,
    action: ActionAuditCommerce,
    motif: string | null,
    avant: StatutCommande,
    apres: StatutCommande
  ): Commande {
    const maintenant = new Date().toISOString();
    const changee = schemaCommande.parse({
      ...commande,
      ...champs,
      audit: ajouterLigneAudit(
        commande.audit,
        this.ligneAudit(action, motif, avant, apres, maintenant)
      ),
      misAJourLe: maintenant,
    } satisfies Commande);

    this.remplacerCommande(changee);
    return changee;
  }

  /** Construit une ligne d’audit signée par l’acteur de la session. */
  private ligneAudit(
    action: ActionAuditCommerce,
    motif: string | null,
    avant: string,
    apres: string,
    horodatage: string
  ): LigneAuditCommerce {
    return {
      id: crypto.randomUUID(),
      action,
      acteur: this.acteur,
      motif,
      avant,
      apres,
      horodatage,
    };
  }

  /** Valide un motif de transition, ou refuse avec le premier problème. */
  private lireMotif(saisie: unknown): string {
    const valide = schemaSaisieMotif.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }
    return valide.data.motif;
  }

  /** Remplace une commande à sa place, sans laisser deux copies divergentes. */
  private remplacerCommande(commande: Commande): void {
    const index = this.commandes.findIndex((candidat) => candidat.id === commande.id);
    this.commandes[index] = commande;
  }

  /** Remplace un paiement à sa place. */
  private remplacerPaiement(paiement: Paiement): void {
    const index = this.paiements.findIndex((candidat) => candidat.id === paiement.id);
    this.paiements[index] = paiement;
  }

  /** Résolution d’une commande par identifiant. */
  private trouverCommande(id: unknown): Commande {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "Identifiant de commande invalide."
      );
    }

    const commande = this.commandes.find((candidat) => candidat.id === id);
    if (!commande) {
      throw new ErreurRepository("NOT_FOUND", "Cette commande n’existe pas.");
    }
    return commande;
  }

  /** Résolution d’un paiement par identifiant. */
  private trouverPaiement(id: unknown): Paiement {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "Identifiant de paiement invalide."
      );
    }

    const paiement = this.paiements.find((candidat) => candidat.id === id);
    if (!paiement) {
      throw new ErreurRepository("NOT_FOUND", "Ce paiement n’existe pas.");
    }
    return paiement;
  }

  /**
   * Vérifie que les fixtures racontent une seule histoire.
   *
   * Trois dérives sont fatales : un montant payé qui ne correspond pas aux
   * succès, un paiement orphelin, et deux références identiques. Les taire
   * produirait un écran crédible sur des données fausses.
   */
  private verifierCoherence(): void {
    const references = new Set<string>();
    const referencesCinetpay = new Set<string>();

    for (const commande of this.commandes) {
      if (references.has(commande.reference)) {
        throw new ErreurRepository(
          "INTERNAL",
          `Référence de commande dupliquée : ${commande.reference}.`
        );
      }
      references.add(commande.reference);

      const paiements = this.paiementsDe(commande.id);
      const montantPaye = montantPayeDepuisPaiements(paiements);
      if (montantPaye !== commande.montantPayeFcfa) {
        throw new ErreurRepository(
          "INTERNAL",
          `Montant payé incohérent pour ${commande.reference} : ` +
            `${commande.montantPayeFcfa} annoncés, ${montantPaye} encaissés.`
        );
      }
    }

    for (const paiement of this.paiements) {
      const commande = this.commandes.find(
        (candidat) => candidat.id === paiement.commandeId
      );
      if (!commande) {
        throw new ErreurRepository(
          "INTERNAL",
          `Paiement orphelin : ${paiement.referenceCinetpay ?? paiement.id}.`
        );
      }
      if (
        paiement.commandeReference !== commande.reference ||
        paiement.clientNom !== commande.clientNom
      ) {
        throw new ErreurRepository(
          "INTERNAL",
          `Paiement ${paiement.referenceCinetpay ?? paiement.id} rattaché à une autre commande.`
        );
      }
      if (paiement.referenceCinetpay !== null) {
        if (referencesCinetpay.has(paiement.referenceCinetpay)) {
          throw new ErreurRepository(
            "INTERNAL",
            `Référence CinetPay dupliquée : ${paiement.referenceCinetpay}.`
          );
        }
        referencesCinetpay.add(paiement.referenceCinetpay);
      }
    }
  }
}

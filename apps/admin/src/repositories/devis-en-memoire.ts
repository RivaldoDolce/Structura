import {
  LIBELLES_STATUTS_DEVIS,
  ajouterLigneHistorique,
  raisonRefusModificationDevis,
  raisonRefusTransitionDevis,
  trierDevis,
} from "@/domaine/devis";
import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";

import { schemaIdentifiant } from "@/schemas/base";
import {
  schemaDevis,
  schemaSaisieCreationDevis,
  schemaSaisieDevis,
} from "@/schemas/devis";

import { ErreurRepository } from "./erreur-repository";

import type { StatutDevis } from "@/domaine/devis";
import type { Devis } from "@/schemas/devis";

/**
 * Magasin en mémoire des devis (cahier §25).
 *
 * Il reproduit ce que fera le service : validation à la frontière, erreurs au
 * code qui correspondra à la réponse HTTP, unicité de la référence et machine
 * à états. Chaque transition écrit une ligne d'historique : la fiche raconte
 * ce qui lui est arrivé, plutôt que de laisser l'opérateur le reconstituer.
 *
 * La création force `RECU` et efface tout montant final fourni : un devis
 * n'est accepté que par le geste qui l'accepte, jamais par un champ de
 * création.
 */
export class DevisEnMemoire {
  private readonly devis: Devis[];

  constructor(source: readonly Devis[]) {
    this.devis = source.map((fiche) => schemaDevis.parse(fiche));
  }

  /** Devis triés : dernière modification d'abord, nom du client en départage. */
  async lister(): Promise<Devis[]> {
    return copier(trierDevis(this.devis));
  }

  /** Fiche d'un devis, ou refus `NOT_FOUND`. */
  async obtenir(id: unknown): Promise<Devis> {
    return copier(this.trouver(id));
  }

  /** Crée un devis en statut `RECU`. */
  async creer(saisie: unknown): Promise<Devis> {
    const valide = schemaSaisieCreationDevis.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }
    const donnees = valide.data;

    this.refuserUnicite(donnees.reference, null);

    const maintenant = new Date().toISOString();
    const cree = schemaDevis.parse({
      id: crypto.randomUUID(),
      reference: donnees.reference,
      leadId: donnees.leadId,
      clientNom: donnees.clientNom,
      clientEmail: donnees.clientEmail,
      clientTelephone: donnees.clientTelephone,
      montantEstime: donnees.montantEstime,
      montantFinal: null,
      statut: "RECU",
      expiration: donnees.expiration,
      pdf: donnees.pdf,
      notes: donnees.notes,
      historique: donnees.historique,
      creeLe: maintenant,
      misAJourLe: maintenant,
    } satisfies Devis);

    this.devis.push(cree);
    return copier(cree);
  }

  /** Modifie un devis ouvert. Un devis clos ne se modifie plus. */
  async modifier(id: unknown, saisie: unknown): Promise<Devis> {
    const fiche = this.trouver(id);
    const refus = raisonRefusModificationDevis(fiche);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const valide = schemaSaisieDevis.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }
    const donnees = valide.data;

    const modifie = schemaDevis.parse({
      ...fiche,
      ...donnees,
      reference: fiche.reference,
      statut: fiche.statut,
      creeLe: fiche.creeLe,
      misAJourLe: new Date().toISOString(),
    } satisfies Devis);

    this.remplacer(modifie);
    return copier(modifie);
  }

  /** Qualifie un devis reçu : `RECU → QUALIFIE`. */
  async qualifier(id: unknown): Promise<Devis> {
    return this.transitionner(id, "QUALIFIE");
  }

  /** Corrige une qualification : `QUALIFIE → RECU`. */
  async remettreEnRecu(id: unknown): Promise<Devis> {
    return this.transitionner(id, "RECU");
  }

  /** Ouvre le travail commercial : `QUALIFIE → EN_COURS`. */
  async commencer(id: unknown): Promise<Devis> {
    return this.transitionner(id, "EN_COURS");
  }

  /**
   * Accepte un devis en cours.
   *
   * Le montant final négocié est conservé s'il a été saisi ; sinon le montant
   * estimé devient la référence contractuelle. Un devis accepté sans montant
   * final serait une acceptation sans prix.
   */
  async accepter(id: unknown): Promise<Devis> {
    const fiche = this.trouver(id);
    const refus = raisonRefusTransitionDevis(fiche.statut, "ACCEPTE");
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const accepte = this.ecrireStatut(fiche, "ACCEPTE", {
      montantFinal: fiche.montantFinal ?? fiche.montantEstime,
    });
    return copier(accepte);
  }

  /** Refuse un devis encore ouvert. */
  async refuser(id: unknown): Promise<Devis> {
    return this.transitionner(id, "REFUSE");
  }

  /** Marque un devis comme expiré, sans le supprimer. */
  async expirer(id: unknown): Promise<Devis> {
    return this.transitionner(id, "EXPIRE");
  }

  /** Applique une transition validée par la machine à états du domaine. */
  private transitionner(id: unknown, cible: StatutDevis): Devis {
    const fiche = this.trouver(id);
    const refus = raisonRefusTransitionDevis(fiche.statut, cible);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    return copier(this.ecrireStatut(fiche, cible));
  }

  /** Réécrit la fiche avec son nouveau statut et sa ligne d'historique. */
  private ecrireStatut(
    fiche: Devis,
    cible: StatutDevis,
    champs: Partial<Devis> = {}
  ): Devis {
    const maintenant = new Date().toISOString();
    const ligne = `${LIBELLES_STATUTS_DEVIS[fiche.statut]} → ${LIBELLES_STATUTS_DEVIS[cible]}`;

    const change = schemaDevis.parse({
      ...fiche,
      ...champs,
      statut: cible,
      historique: ajouterLigneHistorique(fiche.historique, ligne),
      misAJourLe: maintenant,
    } satisfies Devis);

    this.remplacer(change);
    return change;
  }

  /** Réécrit le devis à sa place, sans laisser deux copies divergentes. */
  private remplacer(fiche: Devis): void {
    const index = this.devis.findIndex((candidat) => candidat.id === fiche.id);
    this.devis[index] = fiche;
  }

  /** Refuse si la référence est déjà prise. */
  private refuserUnicite(reference: string, idExclu: string | null): void {
    const occupant = this.devis.find(
      (candidat) => candidat.reference === reference && candidat.id !== idExclu
    );
    if (occupant) {
      throw new ErreurRepository(
        "CONFLICT",
        `La référence « ${reference} » est déjà utilisée par le devis de « ${occupant.clientNom} ».`
      );
    }
  }

  /** Résolution d'un identifiant. */
  private trouver(id: unknown): Devis {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de devis invalide.");
    }

    const fiche = this.devis.find((candidat) => candidat.id === id);
    if (!fiche) {
      throw new ErreurRepository("NOT_FOUND", "Ce devis n'existe pas.");
    }
    return fiche;
  }
}

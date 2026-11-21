import {
  raisonRefusModificationLead,
  raisonRefusTransitionLead,
  scoreLead,
  trierLeads,
} from "@/domaine/leads";
import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";

import { schemaIdentifiant } from "@/schemas/base";
import {
  schemaActiviteLead,
  schemaAssignationLead,
  schemaLead,
  schemaSaisieActiviteLead,
  schemaSaisieCreationLead,
  schemaSaisieLead,
} from "@/schemas/leads";

import { ErreurRepository } from "./erreur-repository";

import type {
  ActiviteLead,
  Lead,
  SaisieActiviteLead,
  SaisieCreationLead,
  SaisieLead,
  StatutLead,
} from "@/schemas/leads";

/**
 * Magasin en mémoire des leads (cahier §24).
 *
 * Il reproduit ce que fera le service : il valide ses entrées et refuse avec le
 * code d'erreur qui correspondra à la réponse HTTP. Invariants tenus : la
 * référence est unique globalement, le score est calculé par le domaine, un
 * lead converti ne se modifie plus, et les transitions de statut suivent la
 * machine à états du domaine.
 *
 * Les activités ont leur propre journal : ajouter une note ne réécrit pas le
 * lead, mais met à jour sa date de dernière activité — c'est elle qui ordonne
 * la file de travail.
 */

/** Champs libres normalisés : un vide vaut `null`, jamais `undefined`. */
type ChampsLead = Pick<
  Lead,
  | "nom"
  | "source"
  | "telephone"
  | "email"
  | "ville"
  | "budget"
  | "besoin"
  | "assigne"
>;

export class LeadsEnMemoire {
  private readonly leads: Lead[];
  private readonly activites: ActiviteLead[];

  constructor(
    source: readonly Lead[],
    activites: readonly ActiviteLead[] = []
  ) {
    this.leads = source.map((lead) => schemaLead.parse(lead));
    this.activites = activites.map((activite) => schemaActiviteLead.parse(activite));

    const idsConnus = new Set(this.leads.map((lead) => lead.id));
    const orpheline = this.activites.find(
      (activite) => !idsConnus.has(activite.leadId)
    );
    if (orpheline !== undefined) {
      throw new Error(
        `Activité orpheline : le lead ${orpheline.leadId} n'existe pas.`
      );
    }
  }

  /** Leads triés : dernière activité d'abord, nom en départage. */
  async lister(): Promise<Lead[]> {
    return copier(trierLeads(this.leads));
  }

  /** Fiche d'un lead, ou refus `NOT_FOUND`. */
  async obtenir(id: unknown): Promise<Lead> {
    return copier(this.trouver(id));
  }

  /**
   * Crée un lead en statut NOUVEAU.
   *
   * Le score est calculé par le domaine à partir de la source et du budget,
   * jamais fourni par l'appelant.
   */
  async creer(saisie: unknown): Promise<Lead> {
    const valide = schemaSaisieCreationLead.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }
    const donnees: SaisieCreationLead = valide.data;

    this.refuserUnicite(donnees.reference, null);

    const maintenant = new Date().toISOString();
    const champs = completerChamps(donnees);
    const cree = schemaLead.parse({
      id: crypto.randomUUID(),
      reference: donnees.reference,
      ...champs,
      statut: "NOUVEAU",
      score: scoreLead({
        source: champs.source,
        budget: champs.budget ?? 0,
      }),
      derniereActivite: maintenant,
      creeLe: maintenant,
      misAJourLe: maintenant,
    } satisfies Lead);

    this.leads.push(cree);
    return copier(cree);
  }

  /**
   * Modifie un lead. Un lead converti ne se modifie plus.
   *
   * Le score est recalculé : changer la source ou le budget change la
   * probabilité de conversion. La dernière activité, elle, ne bouge pas :
   * corriger un numéro n'est pas un contact avec le client.
   */
  async modifier(id: unknown, saisie: unknown): Promise<Lead> {
    const lead = this.trouver(id);
    const refus = raisonRefusModificationLead(lead);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const valide = schemaSaisieLead.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }

    const champs = completerChamps(valide.data);
    const modifie = schemaLead.parse({
      ...lead,
      ...champs,
      score: scoreLead({
        source: champs.source,
        budget: champs.budget ?? 0,
      }),
      misAJourLe: new Date().toISOString(),
    } satisfies Lead);

    this.remplacer(modifie);
    return copier(modifie);
  }

  /** Qualifie un lead : NOUVEAU → QUALIFIE. */
  async qualifier(id: unknown): Promise<Lead> {
    return this.transitionner(id, "QUALIFIE");
  }

  /** Corrige une qualification : QUALIFIE → NOUVEAU. */
  async requalifier(id: unknown): Promise<Lead> {
    return this.transitionner(id, "NOUVEAU");
  }

  /** Alias de contrat : retirer un lead de la file qualifiée le remet en nouveau. */
  async depublier(id: unknown): Promise<Lead> {
    return this.requalifier(id);
  }

  /** Alias de contrat : archiver un lead le clôt comme perdu, sans le supprimer. */
  async archiver(id: unknown): Promise<Lead> {
    return this.perdre(id);
  }

  /** Ouvre le travail commercial : QUALIFIE → EN_COURS. */
  async demarrer(id: unknown): Promise<Lead> {
    return this.transitionner(id, "EN_COURS");
  }

  /** Conclut le lead : QUALIFIE ou EN_COURS → CONVERTI. */
  async convertir(id: unknown): Promise<Lead> {
    return this.transitionner(id, "CONVERTI");
  }

  /** Clôt le lead sans conversion : NOUVEAU, QUALIFIE ou EN_COURS → PERDU. */
  async perdre(id: unknown): Promise<Lead> {
    return this.transitionner(id, "PERDU");
  }

  /**
   * Assigne le lead à un opérateur, ou le remet en file avec `null`.
   *
   * L'assignation ne compte pas comme une activité client : elle met à jour la
   * date de modification, pas la date de dernier contact.
   */
  async assigner(id: unknown, assigne: unknown): Promise<Lead> {
    const lead = this.trouver(id);
    const valide = schemaAssignationLead.safeParse(assigne);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }

    const assigneLead = schemaLead.parse({
      ...lead,
      assigne: valide.data,
      misAJourLe: new Date().toISOString(),
    } satisfies Lead);

    this.remplacer(assigneLead);
    return copier(assigneLead);
  }

  /** Journal d'un lead, le plus récent d'abord. */
  async listerActivites(leadId: unknown): Promise<ActiviteLead[]> {
    const lead = this.trouver(leadId);

    return copier(
      this.activites
        .filter((activite) => activite.leadId === lead.id)
        .sort((a, b) => Date.parse(b.creeLe) - Date.parse(a.creeLe))
    );
  }

  /**
   * Ajoute une activité au journal et horodate le dernier contact.
   *
   * Une activité reste possible sur un lead converti ou perdu : le journal
   * raconte l'histoire, il ne la réécrit pas.
   */
  async ajouterActivite(
    leadId: unknown,
    saisie: unknown
  ): Promise<ActiviteLead> {
    const lead = this.trouver(leadId);
    const valide = schemaSaisieActiviteLead.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }
    const donnees: SaisieActiviteLead = valide.data;

    const maintenant = new Date().toISOString();
    const activite = schemaActiviteLead.parse({
      id: crypto.randomUUID(),
      leadId: lead.id,
      ...donnees,
      creeLe: maintenant,
    } satisfies ActiviteLead);

    this.activites.push(activite);
    this.remplacer(
      schemaLead.parse({
        ...lead,
        derniereActivite: maintenant,
        misAJourLe: maintenant,
      } satisfies Lead)
    );

    return copier(activite);
  }

  /** Applique une transition validée par la machine à états du domaine. */
  private transitionner(id: unknown, cible: StatutLead): Lead {
    const lead = this.trouver(id);
    const refus = raisonRefusTransitionLead(lead.statut, cible);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const maintenant = new Date().toISOString();
    const change = schemaLead.parse({
      ...lead,
      statut: cible,
      derniereActivite: maintenant,
      misAJourLe: maintenant,
    } satisfies Lead);

    this.remplacer(change);
    return copier(change);
  }

  /** Réécrit le lead à sa place, sans laisser deux copies divergentes. */
  private remplacer(lead: Lead): void {
    const index = this.leads.findIndex((candidat) => candidat.id === lead.id);
    this.leads[index] = lead;
  }

  /** Refuse si la référence est déjà prise. */
  private refuserUnicite(reference: string, idExclu: string | null): void {
    const occupant = this.leads.find(
      (candidat) => candidat.reference === reference && candidat.id !== idExclu
    );
    if (occupant) {
      throw new ErreurRepository(
        "CONFLICT",
        `La référence « ${reference} » est déjà utilisée par le lead « ${occupant.nom} ».`
      );
    }
  }

  /** Résolution d'un identifiant. */
  private trouver(id: unknown): Lead {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Identifiant de lead invalide.");
    }

    const lead = this.leads.find((candidat) => candidat.id === id);
    if (!lead) {
      throw new ErreurRepository("NOT_FOUND", "Ce lead n'existe pas.");
    }
    return lead;
  }
}

/** Normalise les champs libres d'une saisie : un vide vaut `null`. */
function completerChamps(saisie: SaisieLead): ChampsLead {
  return {
    nom: saisie.nom,
    source: saisie.source,
    telephone: saisie.telephone ?? null,
    email: saisie.email ?? null,
    ville: saisie.ville ?? null,
    budget: saisie.budget ?? null,
    besoin: saisie.besoin ?? null,
    assigne: saisie.assigne ?? null,
  };
}

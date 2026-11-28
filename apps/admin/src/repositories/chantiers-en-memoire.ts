import {
  avancementAjuste,
  phasePrecedente,
  phaseSuivante,
  raisonRefusAvancement,
  raisonRefusChangementPhase,
  raisonRefusModificationTache,
  raisonRefusTransitionTache,
  trierChantiers,
  trierTaches,
} from "@/domaine/chantiers";
import { copier } from "@/lib/copier-json";
import { premierProbleme } from "@/lib/premier-probleme";

import { schemaIdentifiant } from "@/schemas/base";
import {
  schemaChantier,
  schemaDemandeAppro,
  schemaDepenseChantier,
  schemaDocumentChantier,
  schemaDossierChantier,
  schemaEntreeJournal,
  schemaEquipeChantier,
  schemaIncidentHSE,
  schemaRapportJournalier,
  schemaSaisieAvancement,
  schemaSaisieDepense,
  schemaSaisieJournal,
  schemaSaisieTache,
  schemaStatutTache,
  schemaTache,
} from "@/schemas/chantier";

import { ErreurRepository } from "./erreur-repository";

import type {
  Chantier,
  DemandeAppro,
  DepenseChantier,
  DocumentChantier,
  DossierChantier,
  EntreeJournal,
  EquipeChantier,
  IncidentHSE,
  RapportJournalier,
  Tache,
} from "@/schemas/chantier";

/**
 * Magasin en mémoire des chantiers (cahier §27).
 *
 * Il assemble un dossier par chantier et reproduit les décisions du futur
 * service : phases adjacentes, avancement borné, tâches à machine à états,
 * journal en ajout seul, dépenses validées. Chaque changement de phase ou
 * d’avancement écrit une entrée de journal signée par l’acteur de la session :
 * la trace opérationnelle ne dépend pas de la mémoire de l’opérateur.
 *
 * Le magasin ne crée pas de chantier : un chantier naît d’un projet accepté,
 * comme une commande naît du tunnel public.
 */
export interface OptionsChantiersEnMemoire {
  /** Nom affiché de l’opérateur qui déclenche les mutations. */
  acteur: string;
}

export class ChantiersEnMemoire {
  private readonly chantiers: Chantier[];
  private readonly taches: Tache[];
  private readonly journal: EntreeJournal[];
  private readonly depenses: DepenseChantier[];
  private readonly equipes: EquipeChantier[];
  private readonly rapports: RapportJournalier[];
  private readonly approvisionnements: DemandeAppro[];
  private readonly incidents: IncidentHSE[];
  private readonly documents: DocumentChantier[];
  private readonly acteur: string;

  constructor(
    source: {
      chantiers: readonly Chantier[];
      taches: readonly Tache[];
      journal: readonly EntreeJournal[];
      depenses: readonly DepenseChantier[];
      equipes: readonly EquipeChantier[];
      rapports: readonly RapportJournalier[];
      approvisionnements: readonly DemandeAppro[];
      incidents: readonly IncidentHSE[];
      documents: readonly DocumentChantier[];
    },
    options: OptionsChantiersEnMemoire
  ) {
    this.chantiers = source.chantiers.map((chantier) => schemaChantier.parse(chantier));
    this.taches = source.taches.map((tache) => schemaTache.parse(tache));
    this.journal = source.journal.map((entree) => schemaEntreeJournal.parse(entree));
    this.depenses = source.depenses.map((depense) =>
      schemaDepenseChantier.parse(depense)
    );
    this.equipes = source.equipes.map((equipe) => schemaEquipeChantier.parse(equipe));
    this.rapports = source.rapports.map((rapport) =>
      schemaRapportJournalier.parse(rapport)
    );
    this.approvisionnements = source.approvisionnements.map((appro) =>
      schemaDemandeAppro.parse(appro)
    );
    this.incidents = source.incidents.map((incident) =>
      schemaIncidentHSE.parse(incident)
    );
    this.documents = source.documents.map((document) =>
      schemaDocumentChantier.parse(document)
    );
    this.acteur = options.acteur.trim();

    if (this.acteur.length === 0) {
      throw new ErreurRepository(
        "INTERNAL",
        "Le journal de chantier exige un acteur identifié."
      );
    }

    this.verifierCoherence();
  }

  /** Chantiers triés : phase en cours d’abord, livrés en fin de liste. */
  async listerChantiers(): Promise<Chantier[]> {
    return copier(trierChantiers(this.chantiers));
  }

  /** Dossier complet d’un chantier, sous-dossiers inclus. */
  async obtenirDossier(id: unknown): Promise<DossierChantier> {
    const chantier = this.trouverChantier(id);
    return copier(this.composerDossier(chantier));
  }

  /** Avance d’une phase et écrit la trace correspondante. */
  async avancerPhase(id: unknown): Promise<DossierChantier> {
    const chantier = this.trouverChantier(id);
    const cible = phaseSuivante(chantier.phase);
    if (cible === null) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "Ce chantier est déjà livré : sa phase ne change plus."
      );
    }

    const refus = raisonRefusChangementPhase(chantier.phase, cible);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const maintenant = new Date().toISOString();
    const avancement = avancementAjuste(cible, chantier.pourcentageAvancement);
    const dateFinReelle =
      cible === "LIVRAISON" ? maintenant.slice(0, 10) : null;

    const change = this.ecrireChantier(chantier, {
      phase: cible,
      pourcentageAvancement: avancement,
      dateFinReelle,
      misAJourLe: maintenant,
    });

    this.journaliser(
      chantier.id,
      "Phase du chantier",
      `Passage de la phase « ${chantier.phase} » à « ${cible} », avancement porté à ${avancement} %.`,
      maintenant
    );

    return copier(this.composerDossier(change));
  }

  /** Recule d’une phase pour corriger un dossier, et écrit la trace. */
  async reculerPhase(id: unknown): Promise<DossierChantier> {
    const chantier = this.trouverChantier(id);
    if (chantier.phase === "LIVRAISON") {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "Ce chantier est livré : sa phase ne change plus."
      );
    }

    const cible = phasePrecedente(chantier.phase);
    if (cible === null) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "Ce chantier est déjà à la première phase."
      );
    }

    const refus = raisonRefusChangementPhase(chantier.phase, cible);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const maintenant = new Date().toISOString();
    const avancement = avancementAjuste(cible, chantier.pourcentageAvancement);

    const change = this.ecrireChantier(chantier, {
      phase: cible,
      pourcentageAvancement: avancement,
      dateFinReelle: null,
      misAJourLe: maintenant,
    });

    this.journaliser(
      chantier.id,
      "Correction de phase",
      `Retour de la phase « ${chantier.phase} » à « ${cible} », avancement ramené à ${avancement} %.`,
      maintenant
    );

    return copier(this.composerDossier(change));
  }

  /** Met à jour l’avancement à l’intérieur des bornes de la phase. */
  async mettreAJourAvancement(
    id: unknown,
    saisie: unknown
  ): Promise<DossierChantier> {
    const chantier = this.trouverChantier(id);
    if (chantier.phase === "LIVRAISON") {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "Ce chantier est livré : son avancement reste à 100 %."
      );
    }

    const valide = schemaSaisieAvancement.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }

    const pourcentage = valide.data.pourcentage;
    const refus = raisonRefusAvancement(chantier.phase, pourcentage);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    if (pourcentage === chantier.pourcentageAvancement) {
      return copier(this.composerDossier(chantier));
    }

    const maintenant = new Date().toISOString();
    const change = this.ecrireChantier(chantier, {
      pourcentageAvancement: pourcentage,
      misAJourLe: maintenant,
    });

    this.journaliser(
      chantier.id,
      "Avancement du chantier",
      `Avancement porté de ${chantier.pourcentageAvancement} % à ${pourcentage} %.`,
      maintenant
    );

    return copier(this.composerDossier(change));
  }

  /** Crée une tâche en `A_FAIRE`, à la fin de l’ordre d’exécution. */
  async creerTache(chantierId: unknown, saisie: unknown): Promise<Tache> {
    const chantier = this.trouverChantier(chantierId);
    const valide = schemaSaisieTache.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }

    const maintenant = new Date().toISOString();
    const ordre =
      this.taches
        .filter((tache) => tache.chantierId === chantier.id)
        .reduce((maximum, tache) => Math.max(maximum, tache.ordre), 0) + 1;

    const creee = schemaTache.parse({
      id: crypto.randomUUID(),
      chantierId: chantier.id,
      titre: valide.data.titre,
      description: valide.data.description,
      statut: "A_FAIRE",
      priorite: valide.data.priorite,
      dateDebut: valide.data.dateDebut,
      dateFin: valide.data.dateFin,
      assigneA: valide.data.assigneA,
      ordre,
      creeLe: maintenant,
      misAJourLe: maintenant,
    } satisfies Tache);

    this.taches.push(creee);
    return copier(creee);
  }

  /** Modifie une tâche ouverte : jamais son statut, son ordre ni ses dates techniques. */
  async modifierTache(
    chantierId: unknown,
    tacheId: unknown,
    saisie: unknown
  ): Promise<Tache> {
    const tache = this.trouverTache(chantierId, tacheId);
    const refus = raisonRefusModificationTache(tache);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const valide = schemaSaisieTache.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }

    const changee = schemaTache.parse({
      ...tache,
      ...valide.data,
      statut: tache.statut,
      ordre: tache.ordre,
      creeLe: tache.creeLe,
      misAJourLe: new Date().toISOString(),
    } satisfies Tache);

    this.remplacerTache(changee);
    return copier(changee);
  }

  /** Applique une transition de tâche validée par le domaine. */
  async changerStatutTache(
    chantierId: unknown,
    tacheId: unknown,
    cible: unknown
  ): Promise<Tache> {
    const tache = this.trouverTache(chantierId, tacheId);
    const statut = schemaStatutTache.safeParse(cible);
    if (!statut.success) {
      throw new ErreurRepository("VALIDATION_ERROR", "Statut de tâche invalide.");
    }

    const refus = raisonRefusTransitionTache(tache.statut, statut.data);
    if (refus !== null) {
      throw new ErreurRepository("VALIDATION_ERROR", refus);
    }

    const changee = schemaTache.parse({
      ...tache,
      statut: statut.data,
      misAJourLe: new Date().toISOString(),
    } satisfies Tache);

    this.remplacerTache(changee);
    return copier(changee);
  }

  /** Ajoute une entrée de journal signée par l’acteur de la session. */
  async ajouterEntreeJournal(
    chantierId: unknown,
    saisie: unknown
  ): Promise<DossierChantier> {
    const chantier = this.trouverChantier(chantierId);
    const valide = schemaSaisieJournal.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }

    const maintenant = new Date().toISOString();
    const entree = schemaEntreeJournal.parse({
      id: crypto.randomUUID(),
      chantierId: chantier.id,
      titre: valide.data.titre,
      contenu: valide.data.contenu,
      publieLe: maintenant,
      publiePar: this.acteur,
    } satisfies EntreeJournal);

    this.journal.push(entree);
    return copier(this.composerDossier(chantier));
  }

  /** Ajoute une dépense au dossier, avec son justificatif éventuel. */
  async ajouterDepense(
    chantierId: unknown,
    saisie: unknown
  ): Promise<DossierChantier> {
    const chantier = this.trouverChantier(chantierId);
    const valide = schemaSaisieDepense.safeParse(saisie);
    if (!valide.success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        premierProbleme(valide.error.issues)
      );
    }

    const maintenant = new Date().toISOString();
    const depense = schemaDepenseChantier.parse({
      id: crypto.randomUUID(),
      chantierId: chantier.id,
      libelle: valide.data.libelle,
      montantFcfa: valide.data.montantFcfa,
      categorie: valide.data.categorie,
      justificatifUrl: valide.data.justificatifUrl,
      dateDepense: valide.data.dateDepense,
      creeLe: maintenant,
    } satisfies DepenseChantier);

    this.depenses.push(depense);
    return copier(this.composerDossier(chantier));
  }

  /** Compose le dossier trié d’un chantier. */
  private composerDossier(chantier: Chantier): DossierChantier {
    return schemaDossierChantier.parse({
      chantier,
      taches: trierTaches(
        this.taches.filter((tache) => tache.chantierId === chantier.id)
      ),
      journal: this.journal
        .filter((entree) => entree.chantierId === chantier.id)
        .sort((a, b) => Date.parse(b.publieLe) - Date.parse(a.publieLe)),
      depenses: this.depenses
        .filter((depense) => depense.chantierId === chantier.id)
        .sort((a, b) => b.dateDepense.localeCompare(a.dateDepense, "fr")),
      equipes: this.equipes
        .filter((equipe) => equipe.chantierId === chantier.id)
        .sort((a, b) => a.nom.localeCompare(b.nom, "fr")),
      rapports: this.rapports
        .filter((rapport) => rapport.chantierId === chantier.id)
        .sort((a, b) => b.date.localeCompare(a.date, "fr")),
      approvisionnements: this.approvisionnements
        .filter((appro) => appro.chantierId === chantier.id)
        .sort((a, b) => Date.parse(b.creeLe) - Date.parse(a.creeLe)),
      incidents: this.incidents
        .filter((incident) => incident.chantierId === chantier.id)
        .sort((a, b) => b.date.localeCompare(a.date, "fr")),
      documents: this.documents
        .filter((document) => document.chantierId === chantier.id)
        .sort((a, b) => Date.parse(b.creeLe) - Date.parse(a.creeLe)),
    } satisfies DossierChantier);
  }

  /** Réécrit un chantier à sa place, sans laisser deux copies divergentes. */
  private ecrireChantier(
    chantier: Chantier,
    champs: Partial<Chantier>
  ): Chantier {
    const change = schemaChantier.parse({
      ...chantier,
      ...champs,
    } satisfies Chantier);

    const index = this.chantiers.findIndex((candidat) => candidat.id === change.id);
    this.chantiers[index] = change;
    return change;
  }

  /** Remplace une tâche à sa place. */
  private remplacerTache(tache: Tache): void {
    const index = this.taches.findIndex((candidat) => candidat.id === tache.id);
    this.taches[index] = tache;
  }

  /** Ajoute une ligne au journal, avec la signature et l’heure du service. */
  private journaliser(
    chantierId: string,
    titre: string,
    contenu: string,
    publieLe: string
  ): void {
    this.journal.push(
      schemaEntreeJournal.parse({
        id: crypto.randomUUID(),
        chantierId,
        titre,
        contenu,
        publieLe,
        publiePar: this.acteur,
      } satisfies EntreeJournal)
    );
  }

  /** Résolution d’un chantier par identifiant. */
  private trouverChantier(id: unknown): Chantier {
    if (!schemaIdentifiant.safeParse(id).success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "Identifiant de chantier invalide."
      );
    }

    const chantier = this.chantiers.find((candidat) => candidat.id === id);
    if (!chantier) {
      throw new ErreurRepository("NOT_FOUND", "Ce chantier n’existe pas.");
    }
    return chantier;
  }

  /** Résolution d’une tâche rattachée au chantier demandé. */
  private trouverTache(chantierId: unknown, tacheId: unknown): Tache {
    const chantier = this.trouverChantier(chantierId);
    if (!schemaIdentifiant.safeParse(tacheId).success) {
      throw new ErreurRepository(
        "VALIDATION_ERROR",
        "Identifiant de tâche invalide."
      );
    }

    const tache = this.taches.find(
      (candidat) => candidat.id === tacheId && candidat.chantierId === chantier.id
    );
    if (!tache) {
      throw new ErreurRepository(
        "NOT_FOUND",
        "Cette tâche n’existe pas sur ce chantier."
      );
    }
    return tache;
  }

  /**
   * Vérifie que le dossier est cohérent avant de servir un écran.
   *
   * Un enfant orphelin, deux références de chantier identiques ou deux tâches
   * au même rang sont des erreurs de données, pas des cas d’affichage.
   */
  private verifierCoherence(): void {
    const references = new Set<string>();
    const identifiantsChantier = new Set<string>();

    for (const chantier of this.chantiers) {
      if (references.has(chantier.reference)) {
        throw new ErreurRepository(
          "INTERNAL",
          `Référence de chantier dupliquée : ${chantier.reference}.`
        );
      }
      references.add(chantier.reference);
      identifiantsChantier.add(chantier.id);
    }

    const verifierEnfants = (
      nom: string,
      enfants: readonly { id: string; chantierId: string }[]
    ): void => {
      const vus = new Set<string>();
      for (const enfant of enfants) {
        if (!identifiantsChantier.has(enfant.chantierId)) {
          throw new ErreurRepository(
            "INTERNAL",
            `${nom} orphelin : ${enfant.id}.`
          );
        }
        if (vus.has(enfant.id)) {
          throw new ErreurRepository(
            "INTERNAL",
            `${nom} dupliqué : ${enfant.id}.`
          );
        }
        vus.add(enfant.id);
      }
    };

    verifierEnfants("Tâche", this.taches);
    verifierEnfants("Entrée de journal", this.journal);
    verifierEnfants("Dépense", this.depenses);
    verifierEnfants("Équipe", this.equipes);
    verifierEnfants("Rapport", this.rapports);
    verifierEnfants("Approvisionnement", this.approvisionnements);
    verifierEnfants("Incident HSE", this.incidents);
    verifierEnfants("Document", this.documents);

    for (const chantier of this.chantiers) {
      const ordres = new Set<number>();
      for (const tache of this.taches.filter(
        (candidat) => candidat.chantierId === chantier.id
      )) {
        if (ordres.has(tache.ordre)) {
          throw new ErreurRepository(
            "INTERNAL",
            `Ordre de tâche dupliqué sur ${chantier.reference} : ${tache.ordre}.`
          );
        }
        ordres.add(tache.ordre);
      }
    }
  }
}

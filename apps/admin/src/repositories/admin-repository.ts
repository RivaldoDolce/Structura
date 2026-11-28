/**
 * Contrat du back-office (cahier §32).
 *
 * Toute donnée affichée par un écran transite par cette interface : les pages
 * n'importent ni fixture, ni transport. Deux implémentations sont prévues —
 * `MockAdminRepository` aujourd'hui, une implémentation HTTP derrière `services/api`
 * en Phase 6 — sans modification des écrans.
 *
 * Le contrat s'étend **par lot** : chaque méthode est ajoutée avec l'écran qui
 * la consomme et ses tests. Une méthode sans consommateur serait de la surface
 * à maintenir sans bénéfice.
 */
import type { SessionAdmin, TableauDeBord } from "@/schemas/admin";
import type { SaisieCreationSection, SaisieSection, SectionMetier } from "@/schemas/section";
import type {
  Categorie,
  SaisieCategorie,
  SaisieCreationCategorie,
} from "@/schemas/categorie";
import type { MediaAsset, SaisieEditionMedia, SaisieImportMedia } from "@/schemas/media";
import type { Contenu, SaisieCreationContenu, SaisieContenu } from "@/schemas/contenu";
import type { ProjetPortfolio, SaisieProjetPortfolio } from "@/schemas/portfolio";
import type { Plan, SaisieCreationPlan, SaisiePlan } from "@/schemas/plan";
import type {
  ProduitEbenisterie,
  SaisieCreationProduit,
  SaisieProduit,
} from "@/schemas/ebenisterie";
import type {
  BienImmobilier,
  SaisieCreationBien,
  SaisieBien,
} from "@/schemas/immobilier";
import type { Lead, SaisieCreationLead, SaisieLead } from "@/schemas/leads";
import type { Devis, SaisieCreationDevis, SaisieDevis } from "@/schemas/devis";
import type {
  Commande,
  Paiement,
  ResultatPaiement,
  SaisieMotif,
} from "@/schemas/commerce";
import type {
  Chantier,
  DossierChantier,
  SaisieAvancement,
  SaisieDepense,
  SaisieJournal,
  SaisieTache,
  StatutTache,
  Tache,
} from "@/schemas/chantier";
import type {
  SaisieChangementRole,
  SaisieIdentiteUtilisateur,
  UtilisateurGestion,
} from "@/schemas/utilisateurs";
import type { EvenementAudit } from "@/schemas/activite";
import type { ParametresPlateforme, SaisieParametres } from "@/schemas/parametres";

export interface AdminRepository {
  /** Session courante. En Phase 6, elle portera l'identité renvoyée par le serveur. */
  getSession(): Promise<SessionAdmin>;
  /** Vue globale orientée action du tableau de bord. */
  getDashboard(): Promise<TableauDeBord>;

  /* ------------------------------------------------------------------ */
  /* Sections (§15)                                                       */
  /* ------------------------------------------------------------------ */

  /** Sections triées par ordre d'affichage. */
  listSections(): Promise<SectionMetier[]>;
  /**
   * Crée une section en **brouillon** et lui attribue sa place.
   *
   * Le code technique fait partie de la saisie de création seulement : il est
   * ensuite figé, donc absent du type de modification.
   */
  createSection(saisie: SaisieCreationSection): Promise<SectionMetier>;
  /** Enregistre les champs éditables d'une section existante. */
  updateSection(id: string, saisie: SaisieSection): Promise<SectionMetier>;
  /** Publie une section valide et horodate la publication. */
  publishSection(id: string): Promise<SectionMetier>;
  /** Retire la section du site public et efface la date de publication. */
  unpublishSection(id: string): Promise<SectionMetier>;
  /** Active ou désactive la section sans toucher à son statut de publication. */
  setSectionActive(id: string, actif: boolean): Promise<SectionMetier>;
  /** Archivage doux : la ligne reste consultable, elle perd son statut éditorial. */
  archiveSection(id: string): Promise<SectionMetier>;
  /**
   * Réécrit toutes les positions en une transaction (§11.3).
   *
   * Le contrat reçoit l'ordre **complet** : c'est le serveur qui réécrit les
   * positions, et un ordre partiel produirait deux sections au même rang,
   * état que l'interface ne sait pas corriger.
   */
  reorderSections(ordreComplet: string[]): Promise<SectionMetier[]>;

  /* ------------------------------------------------------------------ */
  /* Categories (§16) : arbre par section                                 */
  /* ------------------------------------------------------------------ */

  /** Categories d'une section, racines puis enfants, triees par ordre. */
  listCategories(sectionId: string): Promise<Categorie[]>;
  /** Cree une categorie en brouillon, a la place demandee dans l'arbre. */
  createCategorie(saisie: SaisieCreationCategorie): Promise<Categorie>;
  /** Enregistre les champs editables : jamais la place dans l'arbre. */
  updateCategorie(id: string, saisie: SaisieCategorie): Promise<Categorie>;
  /** Deplace : nouveau parent et ordre, profondeur recalculee cote service. */
  moveCategorie(id: string, destination: { parentId: string | null; ordre: number }): Promise<Categorie>;
  /** Publie une categorie valide et horodate la publication. */
  publishCategorie(id: string): Promise<Categorie>;
  /** Retire la categorie du site public et efface la date de publication. */
  unpublishCategorie(id: string): Promise<Categorie>;
  /** Archivage doux : la ligne reste consultable, elle perd son statut. */
  archiveCategorie(id: string): Promise<Categorie>;

  /* ------------------------------------------------------------------ */
  /* Medias (§7) : la source canonique des fichiers administrables        */
  /* ------------------------------------------------------------------ */

  /**
   * Actifs de la médiathèque, archivés compris, import le plus récent d'abord.
   *
   * Aucun filtre en paramètre : la grille les applique à partir des règles
   * pures du domaine, et le service recevra les siens avec la pagination
   * (Phase 6). Une surface sans consommateur serait de la dette.
   */
  listMedias(): Promise<MediaAsset[]>;
  /**
   * Importe un **lot atomique** : un fichier refusé refuse le lot entier.
   *
   * Les actifs rendus sont dans l'ordre déposé ; `publicUrl` reste `null` tant
   * que le service n'a pas réellement stocké le fichier (§19).
   */
  importMedias(saisies: SaisieImportMedia[]): Promise<MediaAsset[]>;
  /** Enregistre les métadonnées éditables : jamais le fichier ni son poids. */
  updateMedia(id: string, saisie: SaisieEditionMedia): Promise<MediaAsset>;
  /** Archivage doux, refusé tant que le média est utilisé par un contenu ou un projet. */
  archiveMedia(id: string): Promise<MediaAsset>;

  /* ------------------------------------------------------------------ */
  /* Contenus (§8) : le moteur éditorial générique                        */
  /* ------------------------------------------------------------------ */

  /**
   * Contenus, archivés compris, dernière modification d'abord.
   *
   * Aucun filtre en paramètre : la liste applique les règles pures du domaine,
   * et le service recevra les siens avec la pagination (Phase 6).
   */
  listContenus(): Promise<Contenu[]>;
  /**
   * Crée un contenu en **brouillon**.
   *
   * Le type fait partie de la saisie de création seulement : il est ensuite
   * figé, donc absent du type de modification.
   */
  createContenu(saisie: SaisieCreationContenu): Promise<Contenu>;
  /** Enregistre les champs éditables : jamais le type, le statut ni les dates. */
  updateContenu(id: string, saisie: SaisieContenu): Promise<Contenu>;
  /** Publie un contenu valide et horodate la publication. */
  publishContenu(id: string): Promise<Contenu>;
  /** Retire le contenu du site public et efface la date de publication. */
  unpublishContenu(id: string): Promise<Contenu>;
  /** Archivage doux : la ligne reste consultable, elle perd son statut éditorial. */
  archiveContenu(id: string): Promise<Contenu>;

  /* ------------------------------------------------------------------ */
  /* Portfolio (§10.1 et §23) : les réalisations du site                 */
  /* ------------------------------------------------------------------ */

  /**
   * Projets, archivés compris, dernière modification d'abord.
   *
   * Aucun filtre en paramètre : la liste applique les règles pures du domaine,
   * et le service recevra les siens avec la pagination (Phase 6).
   */
  listProjetsPortfolio(): Promise<ProjetPortfolio[]>;
  /** Crée un projet en **brouillon**, sans publication implicite. */
  createProjetPortfolio(saisie: SaisieProjetPortfolio): Promise<ProjetPortfolio>;
  /** Enregistre les champs éditables : jamais le statut ni les dates. */
  updateProjetPortfolio(id: string, saisie: SaisieProjetPortfolio): Promise<ProjetPortfolio>;
  /** Publie un projet valide — couverture comprise — et horodate la publication. */
  publishProjetPortfolio(id: string): Promise<ProjetPortfolio>;
  /** Retire le projet du site public et efface la date de publication. */
  unpublishProjetPortfolio(id: string): Promise<ProjetPortfolio>;
  /** Archivage doux : la fiche reste consultable, elle perd son statut éditorial. */
  archiveProjetPortfolio(id: string): Promise<ProjetPortfolio>;

  /* ------------------------------------------------------------------ */
  /* Plans (§20) : le catalogue des produits vendus                      */
  /* ------------------------------------------------------------------ */

  /**
   * Plans, archivés compris, dernière modification d'abord.
   *
   * Aucun filtre en paramètre : la liste applique les règles pures du domaine,
   * et le service recevra les siens avec la pagination (Phase 6).
   */
  listPlans(): Promise<Plan[]>;
  /** Crée un plan en **brouillon**, avec sa référence technique unique. */
  createPlan(saisie: SaisieCreationPlan): Promise<Plan>;
  /** Enregistre les champs éditables : jamais la référence, le statut ni les dates. */
  updatePlan(id: string, saisie: SaisiePlan): Promise<Plan>;
  /** Publie un plan valide — couverture comprise — et horodate la publication. */
  publishPlan(id: string): Promise<Plan>;
  /** Retire le plan du site public et efface la date de publication. */
  unpublishPlan(id: string): Promise<Plan>;
  /** Archivage doux : la fiche reste consultable, elle perd son statut éditorial. */
  archivePlan(id: string): Promise<Plan>;

  /* ------------------------------------------------------------------ */
  /* Ébénisterie (§21) : catalogue des produits de l'atelier            */
  /* ------------------------------------------------------------------ */

  /**
   * Produits, archivés compris, dernière modification d'abord.
   *
   * Aucun filtre en paramètre : la liste applique les règles pures du domaine,
   * et le service recevra les siens avec la pagination (Phase 6).
   */
  listProduitsEbenisterie(): Promise<ProduitEbenisterie[]>;
  /**
   * Crée un produit en **brouillon**, avec sa référence technique unique.
   * Publier n'est jamais un effet de bord de la création.
   */
  createProduitEbenisterie(saisie: SaisieCreationProduit): Promise<ProduitEbenisterie>;
  /**
   * Enregistre les champs éditables : jamais la référence, le statut ni les dates.
   */
  updateProduitEbenisterie(id: string, saisie: SaisieProduit): Promise<ProduitEbenisterie>;
  /**
   * Publie un produit valide — couverture comprise — et horodate la publication.
   */
  publishProduitEbenisterie(id: string): Promise<ProduitEbenisterie>;
  /**
   * Retire le produit du site public et efface la date de publication.
   */
  unpublishProduitEbenisterie(id: string): Promise<ProduitEbenisterie>;
  /**
   * Archivage doux : la fiche reste consultable, elle perd son statut éditorial.
   */
  archiveProduitEbenisterie(id: string): Promise<ProduitEbenisterie>;

  /* ------------------------------------------------------------------ */
  /* Immobilier (§22) : annonces de vente et de location              */
  /* ------------------------------------------------------------------ */

  /**
   * Biens, archivés compris, dernière modification d'abord.
   *
   * Aucun filtre en paramètre : la liste applique les règles pures du domaine,
   * et le service recevra les siens avec la pagination (Phase 6).
   */
  listBiensImmobilier(): Promise<BienImmobilier[]>;
  /** Crée un bien en **brouillon**, avec sa référence technique unique. */
  createBienImmobilier(saisie: SaisieCreationBien): Promise<BienImmobilier>;
  /** Enregistre les champs éditables : jamais la référence, le statut ni les dates. */
  updateBienImmobilier(id: string, saisie: SaisieBien): Promise<BienImmobilier>;
  /** Publie un bien valide — couverture comprise — et horodate la publication. */
  publishBienImmobilier(id: string): Promise<BienImmobilier>;
  /** Retire le bien des annonces et efface la date de publication. */
  unpublishBienImmobilier(id: string): Promise<BienImmobilier>;
  /** Archivage doux : la fiche reste consultable, elle perd son statut éditorial. */
  archiveBienImmobilier(id: string): Promise<BienImmobilier>;

  /* ------------------------------------------------------------------ */
  /* Leads (§24) : relation client                                      */
  /* ------------------------------------------------------------------ */

  /** Leads, dernière activité d'abord. */
  listLeads(): Promise<Lead[]>;
  /** Crée un lead en statut NOUVEAU. */
  createLead(saisie: SaisieCreationLead): Promise<Lead>;
  /** Enregistre les champs éditables. Un lead converti ne se modifie pas. */
  updateLead(id: string, saisie: SaisieLead): Promise<Lead>;
  /** Qualifie un lead : NOUVEAU → QUALIFIE. */
  qualifierLead(id: string): Promise<Lead>;
  /** Remet un lead qualifié en NOUVEAU. */
  depublierLead(id: string): Promise<Lead>;
  /** Convertit un lead qualifié : QUALIFIE → CONVERTI. */
  convertirLead(id: string): Promise<Lead>;
  /** Marque un lead comme perdu. */
  perdreLead(id: string): Promise<Lead>;
  /** Archivage d'un lead : marque comme perdu. */
  archiverLead(id: string): Promise<Lead>;

  /* ------------------------------------------------------------------ */
  /* Devis (§25) : propositions commerciales datées                      */
  /* ------------------------------------------------------------------ */

  /** Devis, dernière modification d'abord. */
  listDevis(): Promise<Devis[]>;
  /** Crée un devis en statut RECU, avec sa référence technique unique. */
  createDevis(saisie: SaisieCreationDevis): Promise<Devis>;
  /** Enregistre les champs éditables. Un devis clos ne se modifie pas. */
  updateDevis(id: string, saisie: SaisieDevis): Promise<Devis>;
  /** Qualifie un devis reçu : RECU → QUALIFIE. */
  qualifierDevis(id: string): Promise<Devis>;
  /** Corrige une qualification : QUALIFIE → RECU. */
  remettreDevisEnRecu(id: string): Promise<Devis>;
  /** Ouvre le travail commercial : QUALIFIE → EN_COURS. */
  commencerDevis(id: string): Promise<Devis>;
  /** Accepte un devis en cours et fixe son montant final. */
  accepterDevis(id: string): Promise<Devis>;
  /** Refuse un devis encore ouvert. */
  refuserDevis(id: string): Promise<Devis>;
  /** Marque un devis comme expiré. */
  expirerDevis(id: string): Promise<Devis>;

  /* ------------------------------------------------------------------ */
  /* Commandes et paiements (§26) : vérité financière pilotée serveur   */
  /* ------------------------------------------------------------------ */

  /** Commandes, dernière modification d'abord. */
  listCommandes(): Promise<Commande[]>;
  /** Paiements, plus récent d'abord. */
  listPaiements(): Promise<Paiement[]>;
  /**
   * Marque une commande payée lorsque le montant encaissé couvre le total.
   *
   * Utile quand un webhook a encaissé sans synchroniser le statut. Aucun
   * montant n'est fourni par l'appelant : le dépôt le recalcule.
   */
  marquerCommandePayee(id: string): Promise<Commande>;
  /** Marque une commande payée comme livrée. */
  marquerCommandeLivree(id: string): Promise<Commande>;
  /** Annule une commande non encaissée, avec un motif d'audit. */
  annulerCommande(id: string, saisie: SaisieMotif): Promise<Commande>;
  /** Réconcilie un paiement en attente avec sa preuve CinetPay. */
  reconcilierPaiement(id: string, saisie: SaisieMotif): Promise<ResultatPaiement>;
  /** Déclare qu'un paiement en attente a échoué chez le prestataire. */
  declarerPaiementEchoue(
    id: string,
    saisie: SaisieMotif
  ): Promise<ResultatPaiement>;
  /** Rembourse intégralement le paiement d'une commande payée, non livrée. */
  rembourserPaiement(id: string, saisie: SaisieMotif): Promise<ResultatPaiement>;

  /* ------------------------------------------------------------------ */
  /* Chantiers (§27) : supervision et opérations                        */
  /* ------------------------------------------------------------------ */

  /** Chantiers, phase en cours d'abord, livrés en fin de liste. */
  listChantiers(): Promise<Chantier[]>;
  /** Dossier complet : tâches, journal, dépenses et sous-dossiers en lecture. */
  getDossierChantier(id: string): Promise<DossierChantier>;
  /** Avance d'une phase et inscrit la trace au journal. */
  avancerPhaseChantier(id: string): Promise<DossierChantier>;
  /** Recule d'une phase pour corriger le dossier, avec trace. */
  reculerPhaseChantier(id: string): Promise<DossierChantier>;
  /** Met à jour l'avancement dans les bornes de la phase. */
  mettreAJourAvancementChantier(
    id: string,
    saisie: SaisieAvancement
  ): Promise<DossierChantier>;
  /** Crée une tâche en `A_FAIRE`, à la fin de l'ordre d'exécution. */
  creerTache(chantierId: string, saisie: SaisieTache): Promise<Tache>;
  /** Modifie une tâche ouverte : jamais son statut ni son ordre. */
  modifierTache(
    chantierId: string,
    tacheId: string,
    saisie: SaisieTache
  ): Promise<Tache>;
  /** Applique une transition de tâche validée par le domaine. */
  changerStatutTache(
    chantierId: string,
    tacheId: string,
    statut: StatutTache
  ): Promise<Tache>;
  /** Ajoute une entrée de journal signée par l'acteur de la session. */
  ajouterEntreeJournal(
    chantierId: string,
    saisie: SaisieJournal
  ): Promise<DossierChantier>;
  /** Ajoute une dépense au dossier, justificatif HTTPS facultatif. */
  ajouterDepenseChantier(
    chantierId: string,
    saisie: SaisieDepense
  ): Promise<DossierChantier>;

  /* ------------------------------------------------------------------ */
  /* Utilisateurs et permissions (§28)                                  */
  /* ------------------------------------------------------------------ */

  /** Annuaire trié par autorité décroissante, puis par nom. */
  listUtilisateurs(): Promise<UtilisateurGestion[]>;
  /** Modifie l'identité d'un compte, jamais son adresse ni son rôle. */
  modifierIdentiteUtilisateur(
    id: string,
    saisie: SaisieIdentiteUtilisateur
  ): Promise<UtilisateurGestion>;
  /** Attribue un rôle strictement inférieur à celui de l'acteur. */
  changerRoleUtilisateur(
    id: string,
    saisie: SaisieChangementRole
  ): Promise<UtilisateurGestion>;
  /** Révoque l'accès d'un compte (suppression douce). */
  revoquerUtilisateur(id: string): Promise<UtilisateurGestion>;
  /** Rétablit un compte révoqué dans son statut antérieur. */
  reactiverUtilisateur(id: string): Promise<UtilisateurGestion>;

  /* ------------------------------------------------------------------ */
  /* Paramètres et activité (§30, §37)                                  */
  /* ------------------------------------------------------------------ */

  /** Paramètres uniques de la plateforme, recopiés à la lecture. */
  lireParametres(): Promise<ParametresPlateforme>;
  /** Enregistre les paramètres complets, signés par l'acteur de la session. */
  enregistrerParametres(saisie: SaisieParametres): Promise<ParametresPlateforme>;
  /** Journal d'audit en lecture seule, du plus récent au plus ancien. */
  listerActivite(): Promise<EvenementAudit[]>;
}

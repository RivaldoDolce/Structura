import { copier } from "@/lib/copier-json";
import {
  compteursMetier,
  dernierePublication,
  repartitionParPhase,
  segmentsPipeline,
  seriePublications,
} from "@/domaine/tableau-de-bord";

import { CATEGORIES_DEMO } from "@/fixtures/categories";
import { CONTENUS_DEMO } from "@/fixtures/contenus";
import { COMMANDES_DEMO, PAIEMENTS_DEMO } from "@/fixtures/commerce";
import {
  APPROVISIONNEMENTS_DEMO,
  CHANTIERS_DEMO,
  DEPENSES_CHANTIERS_DEMO,
  DOCUMENTS_DEMO,
  EQUIPES_DEMO,
  INCIDENTS_HSE_DEMO,
  JOURNAL_CHANTIERS_DEMO,
  RAPPORTS_DEMO,
  TACHES_DEMO,
} from "@/fixtures/chantiers";
import { DEVIS_DEMO } from "@/fixtures/devis";
import { MEDIAS_DEMO } from "@/fixtures/medias";
import { PRODUITS_EBENISTERIE_DEMO } from "@/fixtures/produits-ebenisterie";
import { BIENS_IMMOBILIER_DEMO } from "@/fixtures/biens-immobilier";
import { LEADS_DEMO } from "@/fixtures/leads";
import { PLANS_DEMO } from "@/fixtures/plans";
import { PROJETS_PORTFOLIO_DEMO } from "@/fixtures/projets-portfolio";
import { SECTIONS_DEMO } from "@/fixtures/sections";
import { TABLEAU_DE_BORD } from "@/fixtures/tableau-de-bord";
import { UTILISATEURS_DEMO } from "@/fixtures/utilisateurs";
import { PARAMETRES_DEMO } from "@/fixtures/parametres";
import { EVENEMENTS_AUDIT_DEMO } from "@/fixtures/activite";
import { sessionPourRole } from "@/fixtures/session";
import { schemaSession, schemaTableauDeBord, schemaTableauDeBordStatique } from "@/schemas/admin";
import { CategoriesEnMemoire } from "./categories-en-memoire";
import { ContenusEnMemoire } from "./contenus-en-memoire";
import { MediasEnMemoire } from "./medias-en-memoire";
import { PlansEnMemoire } from "./plans-en-memoire";
import { ProduitsEbenisterieEnMemoire } from "./produits-ebenisterie-en-memoire";
import { BiensImmobilierEnMemoire } from "./biens-immobilier-en-memoire";
import { LeadsEnMemoire } from "./leads-en-memoire";
import { ChantiersEnMemoire } from "./chantiers-en-memoire";
import { CommerceEnMemoire } from "./commerce-en-memoire";
import { DevisEnMemoire } from "./devis-en-memoire";
import { ProjetsPortfolioEnMemoire } from "./projets-portfolio-en-memoire";
import { SectionsEnMemoire } from "./sections-en-memoire";
import { UtilisateursEnMemoire } from "./utilisateurs-en-memoire";
import { ParametresEnMemoire } from "./parametres-en-memoire";
import { JournalAuditEnMemoire } from "./journal-audit-en-memoire";

import type { RoleKey } from "@contracts/roles";
import type { SessionAdmin, SocleTableauDeBord, TableauDeBord } from "@/schemas/admin";
import type {
  SaisieChangementRole,
  SaisieIdentiteUtilisateur,
  UtilisateurGestion,
} from "@/schemas/utilisateurs";
import type { EvenementAudit } from "@/schemas/activite";
import type { ParametresPlateforme, SaisieParametres } from "@/schemas/parametres";
import type {
  Categorie,
  SaisieCategorie,
  SaisieCreationCategorie,
} from "@/schemas/categorie";
import type { MediaAsset, SaisieEditionMedia, SaisieImportMedia } from "@/schemas/media";
import type { SaisieCreationSection, SaisieSection, SectionMetier } from "@/schemas/section";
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

import type { AdminRepository } from "./admin-repository";

export interface OptionsMockRepository {
  /** Rôle de la session délivrée — sert aux tests de permissions et à la démonstration. */
  role?: RoleKey;
  /** Délai artificiel, pour rendre visibles les états de chargement de l'interface. */
  latenceMs?: number;
}

/**
 * Implémentation en mémoire du contrat.
 *
 * Elle se comporte comme le fera l'API : les données sont validées une fois à
 * la frontière, puis recopiées à chaque lecture — un écran qui modifierait la
 * valeur reçue ne corrompt pas la source, au prix d'un objet figé.
 *
 * Les sections ont leur propre magasin (`SectionsEnMemoire`) : les règles de
 * publication et de réordonnancement sont des décisions de gestion, et elles
 * n'ont rien à faire dans un dépôt qui se contente de livrer la session et le
 * tableau de bord.
 */
export class MockAdminRepository implements AdminRepository {
  private readonly session: SessionAdmin;
  private readonly tableauDeBord: SocleTableauDeBord;
  private readonly sections: SectionsEnMemoire;
  private readonly categories: CategoriesEnMemoire;
  private readonly medias: MediasEnMemoire;
  private readonly contenus: ContenusEnMemoire;
  private readonly projets: ProjetsPortfolioEnMemoire;
  private readonly plans: PlansEnMemoire;
  private readonly ebenisterie: ProduitsEbenisterieEnMemoire;
  private readonly immobilier: BiensImmobilierEnMemoire;
  private readonly leads: LeadsEnMemoire;
  private readonly devis: DevisEnMemoire;
  private readonly commerce: CommerceEnMemoire;
  private readonly chantiers: ChantiersEnMemoire;
  private readonly utilisateurs: UtilisateursEnMemoire;
  private readonly parametres: ParametresEnMemoire;
  private readonly journal: JournalAuditEnMemoire;
  private readonly latenceMs: number;

  constructor(options: OptionsMockRepository = {}) {
    this.session = schemaSession.parse(sessionPourRole(options.role ?? "SUPER_ADMIN"));
    this.tableauDeBord = schemaTableauDeBordStatique.parse(TABLEAU_DE_BORD);
    this.sections = new SectionsEnMemoire(SECTIONS_DEMO);
    this.categories = new CategoriesEnMemoire(CATEGORIES_DEMO);
    this.medias = new MediasEnMemoire(MEDIAS_DEMO);
    this.contenus = new ContenusEnMemoire(CONTENUS_DEMO, {
      sectionExiste: (id) => this.sections.existe(id),
      categorieDeSection: (sectionId, categorieId) =>
        this.categories.appartientA(sectionId, categorieId),
      mediaPourCouverture: (id) => this.medias.pourImage(id),
      ajusterUtilisation: (mediaId, delta) => this.medias.ajusterUtilisations(mediaId, delta),
    });
    this.projets = new ProjetsPortfolioEnMemoire(PROJETS_PORTFOLIO_DEMO, {
      sectionExiste: (id) => this.sections.existe(id),
      categorieDeSection: (sectionId, categorieId) =>
        this.categories.appartientA(sectionId, categorieId),
      mediaPourImage: (id) => this.medias.pourImage(id),
      contenuPourAssociation: (id) => this.contenus.pourAssociation(id),
      ajusterUtilisation: (mediaId, delta) => this.medias.ajusterUtilisations(mediaId, delta),
    });
    this.plans = new PlansEnMemoire(PLANS_DEMO, {
      mediaPourImage: (id) => this.medias.pourImage(id),
      mediaPourDocument: (id) => this.medias.pourDocument(id),
      ajusterUtilisation: (mediaId, delta) => this.medias.ajusterUtilisations(mediaId, delta),
    });
    this.ebenisterie = new ProduitsEbenisterieEnMemoire(PRODUITS_EBENISTERIE_DEMO, {
      mediaPourImage: (id) => this.medias.pourImage(id),
      ajusterUtilisation: (mediaId, delta) => this.medias.ajusterUtilisations(mediaId, delta),
    });
    this.immobilier = new BiensImmobilierEnMemoire(BIENS_IMMOBILIER_DEMO, {
      mediaPourImage: (id) => this.medias.pourImage(id),
      mediaPourDocument: (id) => this.medias.pourDocument(id),
      ajusterUtilisation: (mediaId, delta) => this.medias.ajusterUtilisations(mediaId, delta),
    });
    this.leads = new LeadsEnMemoire(LEADS_DEMO);
    this.devis = new DevisEnMemoire(DEVIS_DEMO);
    this.commerce = new CommerceEnMemoire(COMMANDES_DEMO, PAIEMENTS_DEMO, {
      acteur: `${this.session.utilisateur.prenom} ${this.session.utilisateur.nom}`,
    });
    this.chantiers = new ChantiersEnMemoire(
      {
        chantiers: CHANTIERS_DEMO,
        taches: TACHES_DEMO,
        journal: JOURNAL_CHANTIERS_DEMO,
        depenses: DEPENSES_CHANTIERS_DEMO,
        equipes: EQUIPES_DEMO,
        rapports: RAPPORTS_DEMO,
        approvisionnements: APPROVISIONNEMENTS_DEMO,
        incidents: INCIDENTS_HSE_DEMO,
        documents: DOCUMENTS_DEMO,
      },
      {
        acteur: `${this.session.utilisateur.prenom} ${this.session.utilisateur.nom}`,
      }
    );
    const acteurAudit = {
      id: this.session.utilisateur.id,
      role: this.session.utilisateur.role,
      nom: `${this.session.utilisateur.prenom} ${this.session.utilisateur.nom}`,
    };
    this.journal = new JournalAuditEnMemoire(EVENEMENTS_AUDIT_DEMO, acteurAudit);
    this.parametres = new ParametresEnMemoire(
      PARAMETRES_DEMO,
      acteurAudit,
      (entree) => this.journal.consigner(entree)
    );
    this.utilisateurs = new UtilisateursEnMemoire(
      UTILISATEURS_DEMO,
      {
        id: this.session.utilisateur.id,
        role: this.session.utilisateur.role,
      },
      (entree) => this.journal.consigner(entree)
    );
    this.latenceMs = Math.max(0, options.latenceMs ?? 0);
  }

  async getSession(): Promise<SessionAdmin> {
    await this.attendre();
    return copier(this.session);
  }

  /**
   * Tableau de bord : les bandes qualitatives viennent du socle de
   * démonstration, les chiffres sont projetés sur les dépôts.
   *
   * Le rail, le pipeline et les phases se lisent donc sur les mêmes lignes que
   * les écrans de liste, à la même seconde. Le résultat repasse par le schéma :
   * une projection qui produirait un nombre absurde échoue ici, pas à l'écran.
   */
  async getDashboard(): Promise<TableauDeBord> {
    await this.attendre();
    const [leads, devis, commandes, contenus, chantiers, journal] = await Promise.all([
      this.leads.lister(),
      this.devis.lister(),
      this.commerce.listerCommandes(),
      this.contenus.lister(),
      this.chantiers.listerChantiers(),
      this.journal.lister(),
    ]);

    return copier(
      schemaTableauDeBord.parse({
        ...this.tableauDeBord,
        compteurs: compteursMetier({ leads, devis, commandes, contenus }),
        serieActivite: seriePublications(journal, dernierePublication(journal) ?? new Date()),
        pipeline: segmentsPipeline({
          leads: leads.length,
          devis: devis.length,
          commandes: commandes.length,
          chantiers: chantiers.length,
        }),
        chantiersParPhase: repartitionParPhase(chantiers),
      })
    );
  }

  async listSections(): Promise<SectionMetier[]> {
    await this.attendre();
    const sections = await this.sections.lister();
    const contenus = await this.contenus.lister();

    // Les compteurs sont une projection du service, jamais une valeur stockée :
    // une section créée puis remplie de contenus ne peut pas afficher un zéro
    // qui contredirait l'écran des contenus.
    const nbCategories = new Map<string, number>();
    await Promise.all(
      sections.map(async (section) => {
        nbCategories.set(section.id, (await this.categories.lister(section.id)).length);
      })
    );

    return sections.map((section) => ({
      ...section,
      nbCategories: nbCategories.get(section.id) ?? 0,
      nbContenus: contenus.filter((contenu) => contenu.sectionId === section.id).length,
    }));
  }

  async createSection(saisie: SaisieCreationSection): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.creer(saisie);
  }

  async updateSection(id: string, saisie: SaisieSection): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.modifier(id, saisie);
  }

  async publishSection(id: string): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.publier(id);
  }

  async unpublishSection(id: string): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.depublier(id);
  }

  async setSectionActive(id: string, actif: boolean): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.definirActif(id, actif);
  }

  async archiveSection(id: string): Promise<SectionMetier> {
    await this.attendre();
    return this.sections.archiver(id);
  }

  async reorderSections(ordreComplet: string[]): Promise<SectionMetier[]> {
    await this.attendre();
    return this.sections.reordonner(ordreComplet);
  }

  /* ------------------------------------------------------------------ */
  /* Categories : meme cadence que les sections                          */
  /* ------------------------------------------------------------------ */

  async listCategories(sectionId: string): Promise<Categorie[]> {
    await this.attendre();
    const categories = await this.categories.lister(sectionId);
    const contenus = await this.contenus.lister();

    return categories.map((categorie) => ({
      ...categorie,
      nbContenus: contenus.filter((contenu) => contenu.categorieId === categorie.id).length,
    }));
  }

  async createCategorie(saisie: SaisieCreationCategorie): Promise<Categorie> {
    await this.attendre();
    return this.categories.creer(saisie);
  }

  async updateCategorie(id: string, saisie: SaisieCategorie): Promise<Categorie> {
    await this.attendre();
    return this.categories.modifier(id, saisie);
  }

  async moveCategorie(
    id: string,
    destination: { parentId: string | null; ordre: number }
  ): Promise<Categorie> {
    await this.attendre();
    return this.categories.deplacer(id, destination);
  }

  async publishCategorie(id: string): Promise<Categorie> {
    await this.attendre();
    return this.categories.publier(id);
  }

  async unpublishCategorie(id: string): Promise<Categorie> {
    await this.attendre();
    return this.categories.depublier(id);
  }

  async archiveCategorie(id: string): Promise<Categorie> {
    await this.attendre();
    return this.categories.archiver(id);
  }

  /* ------------------------------------------------------------------ */
  /* Medias : meme cadence que les sections                              */
  /* ------------------------------------------------------------------ */

  async listMedias(): Promise<MediaAsset[]> {
    await this.attendre();
    return this.medias.lister();
  }

  async importMedias(saisies: SaisieImportMedia[]): Promise<MediaAsset[]> {
    await this.attendre();
    return this.medias.importer(saisies);
  }

  async updateMedia(id: string, saisie: SaisieEditionMedia): Promise<MediaAsset> {
    await this.attendre();
    return this.medias.modifier(id, saisie);
  }

  async archiveMedia(id: string): Promise<MediaAsset> {
    await this.attendre();
    return this.medias.archiver(id);
  }

  /* ------------------------------------------------------------------ */
  /* Contenus : meme cadence que les sections                            */
  /* ------------------------------------------------------------------ */

  async listContenus(): Promise<Contenu[]> {
    await this.attendre();
    return this.contenus.lister();
  }

  async createContenu(saisie: SaisieCreationContenu): Promise<Contenu> {
    await this.attendre();
    return this.contenus.creer(saisie);
  }

  async updateContenu(id: string, saisie: SaisieContenu): Promise<Contenu> {
    await this.attendre();
    return this.contenus.modifier(id, saisie);
  }

  async publishContenu(id: string): Promise<Contenu> {
    await this.attendre();
    return this.contenus.publier(id);
  }

  async unpublishContenu(id: string): Promise<Contenu> {
    await this.attendre();
    return this.contenus.depublier(id);
  }

  async archiveContenu(id: string): Promise<Contenu> {
    await this.attendre();
    return this.contenus.archiver(id);
  }

  /* ------------------------------------------------------------------ */
  /* Portfolio : meme cadence que les contenus                           */
  /* ------------------------------------------------------------------ */

  async listProjetsPortfolio(): Promise<ProjetPortfolio[]> {
    await this.attendre();
    return this.projets.lister();
  }

  async createProjetPortfolio(saisie: SaisieProjetPortfolio): Promise<ProjetPortfolio> {
    await this.attendre();
    return this.projets.creer(saisie);
  }

  async updateProjetPortfolio(
    id: string,
    saisie: SaisieProjetPortfolio
  ): Promise<ProjetPortfolio> {
    await this.attendre();
    return this.projets.modifier(id, saisie);
  }

  async publishProjetPortfolio(id: string): Promise<ProjetPortfolio> {
    await this.attendre();
    return this.projets.publier(id);
  }

  async unpublishProjetPortfolio(id: string): Promise<ProjetPortfolio> {
    await this.attendre();
    return this.projets.depublier(id);
  }

  async archiveProjetPortfolio(id: string): Promise<ProjetPortfolio> {
    await this.attendre();
    return this.projets.archiver(id);
  }

  /* ------------------------------------------------------------------ */
  /* Plans : meme cadence que le portfolio                               */
  /* ------------------------------------------------------------------ */

  async listPlans(): Promise<Plan[]> {
    await this.attendre();
    return this.plans.lister();
  }

  async createPlan(saisie: SaisieCreationPlan): Promise<Plan> {
    await this.attendre();
    return this.plans.creer(saisie);
  }

  async updatePlan(id: string, saisie: SaisiePlan): Promise<Plan> {
    await this.attendre();
    return this.plans.modifier(id, saisie);
  }

  async publishPlan(id: string): Promise<Plan> {
    await this.attendre();
    return this.plans.publier(id);
  }

  async unpublishPlan(id: string): Promise<Plan> {
    await this.attendre();
    return this.plans.depublier(id);
  }

  async archivePlan(id: string): Promise<Plan> {
    await this.attendre();
    return this.plans.archiver(id);
  }

  /* ------------------------------------------------------------------ */
  /* Ébénisterie : meme cadence que les plans                           */
  /* ------------------------------------------------------------------ */

  async listProduitsEbenisterie(): Promise<ProduitEbenisterie[]> {
    await this.attendre();
    return this.ebenisterie.lister();
  }

  async createProduitEbenisterie(
    saisie: SaisieCreationProduit
  ): Promise<ProduitEbenisterie> {
    await this.attendre();
    return this.ebenisterie.creer(saisie);
  }

  async updateProduitEbenisterie(
    id: string,
    saisie: SaisieProduit
  ): Promise<ProduitEbenisterie> {
    await this.attendre();
    return this.ebenisterie.modifier(id, saisie);
  }

  async publishProduitEbenisterie(id: string): Promise<ProduitEbenisterie> {
    await this.attendre();
    return this.ebenisterie.publier(id);
  }

  async unpublishProduitEbenisterie(id: string): Promise<ProduitEbenisterie> {
    await this.attendre();
    return this.ebenisterie.depublier(id);
  }

  async archiveProduitEbenisterie(id: string): Promise<ProduitEbenisterie> {
    await this.attendre();
    return this.ebenisterie.archiver(id);
  }

  /* ------------------------------------------------------------------ */
  /* Immobilier : meme cadence que l'ebenisterie                        */
  /* ------------------------------------------------------------------ */

  async listBiensImmobilier(): Promise<BienImmobilier[]> {
    await this.attendre();
    return this.immobilier.lister();
  }

  async createBienImmobilier(
    saisie: SaisieCreationBien
  ): Promise<BienImmobilier> {
    await this.attendre();
    return this.immobilier.creer(saisie);
  }

  async updateBienImmobilier(
    id: string,
    saisie: SaisieBien
  ): Promise<BienImmobilier> {
    await this.attendre();
    return this.immobilier.modifier(id, saisie);
  }

  async publishBienImmobilier(id: string): Promise<BienImmobilier> {
    await this.attendre();
    return this.immobilier.publier(id);
  }

  async unpublishBienImmobilier(id: string): Promise<BienImmobilier> {
    await this.attendre();
    return this.immobilier.depublier(id);
  }

  async archiveBienImmobilier(id: string): Promise<BienImmobilier> {
    await this.attendre();
    return this.immobilier.archiver(id);
  }

  /* ------------------------------------------------------------------ */
  /* Leads : meme cadence que l'immobilier                              */
  /* ------------------------------------------------------------------ */

  async listLeads(): Promise<Lead[]> {
    await this.attendre();
    return this.leads.lister();
  }

  async createLead(saisie: SaisieCreationLead): Promise<Lead> {
    await this.attendre();
    return this.leads.creer(saisie);
  }

  async updateLead(id: string, saisie: SaisieLead): Promise<Lead> {
    await this.attendre();
    return this.leads.modifier(id, saisie);
  }

  async qualifierLead(id: string): Promise<Lead> {
    await this.attendre();
    return this.leads.qualifier(id);
  }

  async depublierLead(id: string): Promise<Lead> {
    await this.attendre();
    return this.leads.depublier(id);
  }

  async convertirLead(id: string): Promise<Lead> {
    await this.attendre();
    return this.leads.convertir(id);
  }

  async perdreLead(id: string): Promise<Lead> {
    await this.attendre();
    return this.leads.perdre(id);
  }

  async archiverLead(id: string): Promise<Lead> {
    await this.attendre();
    return this.leads.archiver(id);
  }

  /* ------------------------------------------------------------------ */
  /* Devis : la proposition commerciale suit sa propre machine à états  */
  /* ------------------------------------------------------------------ */

  async listDevis(): Promise<Devis[]> {
    await this.attendre();
    return this.devis.lister();
  }

  async createDevis(saisie: SaisieCreationDevis): Promise<Devis> {
    await this.attendre();
    return this.devis.creer(saisie);
  }

  async updateDevis(id: string, saisie: SaisieDevis): Promise<Devis> {
    await this.attendre();
    return this.devis.modifier(id, saisie);
  }

  async qualifierDevis(id: string): Promise<Devis> {
    await this.attendre();
    return this.devis.qualifier(id);
  }

  async remettreDevisEnRecu(id: string): Promise<Devis> {
    await this.attendre();
    return this.devis.remettreEnRecu(id);
  }

  async commencerDevis(id: string): Promise<Devis> {
    await this.attendre();
    return this.devis.commencer(id);
  }

  async accepterDevis(id: string): Promise<Devis> {
    await this.attendre();
    return this.devis.accepter(id);
  }

  async refuserDevis(id: string): Promise<Devis> {
    await this.attendre();
    return this.devis.refuser(id);
  }

  async expirerDevis(id: string): Promise<Devis> {
    await this.attendre();
    return this.devis.expirer(id);
  }

  /* ------------------------------------------------------------------ */
  /* Commandes et paiements : le service reste la source financière      */
  /* ------------------------------------------------------------------ */

  async listCommandes(): Promise<Commande[]> {
    await this.attendre();
    return this.commerce.listerCommandes();
  }

  async listPaiements(): Promise<Paiement[]> {
    await this.attendre();
    return this.commerce.listerPaiements();
  }

  async marquerCommandePayee(id: string): Promise<Commande> {
    await this.attendre();
    return this.commerce.marquerPayee(id);
  }

  async marquerCommandeLivree(id: string): Promise<Commande> {
    await this.attendre();
    return this.commerce.livrer(id);
  }

  async annulerCommande(id: string, saisie: SaisieMotif): Promise<Commande> {
    await this.attendre();
    return this.commerce.annuler(id, saisie);
  }

  async reconcilierPaiement(
    id: string,
    saisie: SaisieMotif
  ): Promise<ResultatPaiement> {
    await this.attendre();
    return this.commerce.reconcilierPaiement(id, saisie);
  }

  async declarerPaiementEchoue(
    id: string,
    saisie: SaisieMotif
  ): Promise<ResultatPaiement> {
    await this.attendre();
    return this.commerce.declarerPaiementEchoue(id, saisie);
  }

  async rembourserPaiement(
    id: string,
    saisie: SaisieMotif
  ): Promise<ResultatPaiement> {
    await this.attendre();
    return this.commerce.rembourserPaiement(id, saisie);
  }

  /* ------------------------------------------------------------------ */
  /* Chantiers : supervision, tâches, journal et dépenses                */
  /* ------------------------------------------------------------------ */

  async listChantiers(): Promise<Chantier[]> {
    await this.attendre();
    return this.chantiers.listerChantiers();
  }

  async getDossierChantier(id: string): Promise<DossierChantier> {
    await this.attendre();
    return this.chantiers.obtenirDossier(id);
  }

  async avancerPhaseChantier(id: string): Promise<DossierChantier> {
    await this.attendre();
    return this.chantiers.avancerPhase(id);
  }

  async reculerPhaseChantier(id: string): Promise<DossierChantier> {
    await this.attendre();
    return this.chantiers.reculerPhase(id);
  }

  async mettreAJourAvancementChantier(
    id: string,
    saisie: SaisieAvancement
  ): Promise<DossierChantier> {
    await this.attendre();
    return this.chantiers.mettreAJourAvancement(id, saisie);
  }

  async creerTache(chantierId: string, saisie: SaisieTache): Promise<Tache> {
    await this.attendre();
    return this.chantiers.creerTache(chantierId, saisie);
  }

  async modifierTache(
    chantierId: string,
    tacheId: string,
    saisie: SaisieTache
  ): Promise<Tache> {
    await this.attendre();
    return this.chantiers.modifierTache(chantierId, tacheId, saisie);
  }

  async changerStatutTache(
    chantierId: string,
    tacheId: string,
    statut: StatutTache
  ): Promise<Tache> {
    await this.attendre();
    return this.chantiers.changerStatutTache(chantierId, tacheId, statut);
  }

  async ajouterEntreeJournal(
    chantierId: string,
    saisie: SaisieJournal
  ): Promise<DossierChantier> {
    await this.attendre();
    return this.chantiers.ajouterEntreeJournal(chantierId, saisie);
  }

  async ajouterDepenseChantier(
    chantierId: string,
    saisie: SaisieDepense
  ): Promise<DossierChantier> {
    await this.attendre();
    return this.chantiers.ajouterDepense(chantierId, saisie);
  }

  /* ------------------------------------------------------------------ */
  /* Utilisateurs et permissions (§28)                                  */
  /* ------------------------------------------------------------------ */

  async listUtilisateurs(): Promise<UtilisateurGestion[]> {
    await this.attendre();
    return this.utilisateurs.lister();
  }

  async modifierIdentiteUtilisateur(
    id: string,
    saisie: SaisieIdentiteUtilisateur
  ): Promise<UtilisateurGestion> {
    await this.attendre();
    return this.utilisateurs.modifierIdentite(id, saisie);
  }

  async changerRoleUtilisateur(
    id: string,
    saisie: SaisieChangementRole
  ): Promise<UtilisateurGestion> {
    await this.attendre();
    return this.utilisateurs.changerRole(id, saisie);
  }

  async revoquerUtilisateur(id: string): Promise<UtilisateurGestion> {
    await this.attendre();
    return this.utilisateurs.revoquer(id);
  }

  async reactiverUtilisateur(id: string): Promise<UtilisateurGestion> {
    await this.attendre();
    return this.utilisateurs.reactiver(id);
  }

  async lireParametres(): Promise<ParametresPlateforme> {
    await this.attendre();
    return this.parametres.lire();
  }

  async enregistrerParametres(
    saisie: SaisieParametres
  ): Promise<ParametresPlateforme> {
    await this.attendre();
    return this.parametres.enregistrer(saisie);
  }

  async listerActivite(): Promise<EvenementAudit[]> {
    await this.attendre();
    return this.journal.lister();
  }

  private async attendre(): Promise<void> {
    if (this.latenceMs === 0) {
      return;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, this.latenceMs));
  }
}

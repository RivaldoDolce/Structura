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
import type { SectionMetier } from "@/schemas/section";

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
}

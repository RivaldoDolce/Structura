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

export interface AdminRepository {
  /** Session courante. En Phase 6, elle portera l'identité renvoyée par le serveur. */
  getSession(): Promise<SessionAdmin>;
  /** Vue globale orientée action du tableau de bord. */
  getDashboard(): Promise<TableauDeBord>;
}

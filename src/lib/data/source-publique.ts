import type {
  BienImmobilierPublic,
  CategoriePublique,
  PlanPublic,
  ProjetPortfolioPublic,
  SectionPublique,
} from "./types-publics";

/**
 * Contrat de lecture de la projection publique.
 *
 * Toutes les méthodes sont asynchrones dès maintenant : la Phase 6 remplacera
 * l'adaptateur de démonstration par un adaptateur HTTP sans modifier les pages.
 * Une implémentation doit valider la réponse reçue avant de la rendre et lever
 * une erreur explicite en cas de transport ou de format invalide — jamais une
 * liste vide silencieuse, qui ferait passer une panne pour un catalogue vide.
 *
 * Le magasin refiltre `publie` et recopie les résultats : cette seconde barrière
 * protège le site même si un adaptateur est défaillant.
 */
export interface SourcePublique {
  listerPlans(): Promise<readonly PlanPublic[]>;
  listerBiensImmobiliers(): Promise<readonly BienImmobilierPublic[]>;
  listerProjetsPortfolio(): Promise<readonly ProjetPortfolioPublic[]>;
  listerSections(): Promise<readonly SectionPublique[]>;
  listerCategories(): Promise<readonly CategoriePublique[]>;
}

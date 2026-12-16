/**
 * Contrat public minimal du tunnel de devis.
 *
 * Il ne porte aucune donnée d'autorisation : le serveur revalide chaque champ
 * et refuse tout champ supplémentaire. Les listes fermées évitent qu'une
 * valeur inventée par le navigateur atteigne la base ou l'interface admin.
 */
export const TYPES_DEVIS_PUBLICS = ["INGENIERIE", "EBENISTERIE", "IMMOBILIER"] as const;

export type TypeDevisPublic = (typeof TYPES_DEVIS_PUBLICS)[number];

export const PROJETS_DEVIS_PUBLICS = [
  "construction-neuve",
  "renovation",
  "extension",
  "etude-structure",
] as const;

export type ProjetDevisPublic = (typeof PROJETS_DEVIS_PUBLICS)[number];

export interface DetailsDevisPublique {
  typeProjet: ProjetDevisPublic;
  whatsapp: boolean;
  /** Identifiants serveur des pièces déjà déposées. */
  pieces?: string[];
  /** Frais de dossier (littéral serveur, jamais saisi par le visiteur). */
  fraisDemande?: number;
}

export interface DemandeDevisPublique {
  type: TypeDevisPublic;
  nom: string;
  email?: string;
  telephone?: string;
  description?: string;
  details?: DetailsDevisPublique;
}

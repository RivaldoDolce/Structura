import type { Permission } from "@contracts/permissions";

import type { Icone } from "./icone";

/**
 * Identifiants de module de la navigation. La liste est déclarée ici — et non
 * dans le tableau de navigation — parce que les schémas de données en
 * dépendent : un module renommé doit casser la validation, pas être ignoré
 * silencieusement par un enum recopié.
 */
export const MODULES = [
  "dashboard",
  "sections",
  "categories",
  "contenus",
  "medias",
  "portfolio",
  "plans",
  "ebenisterie",
  "immobilier",
  "leads",
  "devis",
  "commandes",
  "paiements",
  "chantiers",
  "utilisateurs",
  "activite",
  "parametres",
] as const;

export type ModuleId = (typeof MODULES)[number];

/**
 * Une entrée de navigation.
 * `permission: null` = le cahier §28.1 ne définit pas encore de droit pour ce
 * module : l'entrée est réservée aux rôles d'administration (échec par
 * défaut), et le champ reste obligatoire pour que l'absence soit une décision
 * écrite plutôt qu'un oubli.
 * `disponible: false` = module planifié mais non livré : rendu désactivé et
 * étiqueté, jamais un lien qui mènerait à un écran inexistant.
 */
export interface EntreeNavigation {
  id: ModuleId;
  libelle: string;
  /** Route applicative : la sidebar y joint son préfixe de base. */
  route: string;
  /**
   * Routes que ce module possède sans être sous sa propre route.
   * « Catégories » ouvre `/structure/sections/:sectionId/categories` : sans
   * cette déclaration, le chemin commencerait comme celui de « Sections » et
   * c'est « Sections » qui s'éclairerait pendant qu'on travaille ailleurs.
   */
  sousRoutes?: readonly string[];
  permission: Permission | null;
  disponible: boolean;
  /** Icône Lucide, décorative : le libellé porte déjà le sens. */
  icone: Icone;
}

export interface GroupeNavigation {
  id: string;
  libelle: string;
  entrees: EntreeNavigation[];
}

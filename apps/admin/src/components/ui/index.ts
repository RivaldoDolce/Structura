/**
 * Barrel des primitives d'interface.
 *
 * Les écrans importent d'ici (`@/components/ui`) et jamais d'un fichier
 * précis : le jour où une primitive change de fichier, aucun appelant ne
 * bouge. `components/etat` garde son propre barrel — ce sont des états,
 * pas des primitives.
 */
export { Badge } from "./badge";
export type { BadgeProps, TonBadge } from "./badge";
export { Bouton } from "./bouton";
export type { BoutonProps, VarianteBouton } from "./bouton";
export { Champ } from "./champ";
export type { ChampProps } from "./champ";
export { Panneau } from "./panneau";
export type { PanneauProps } from "./panneau";

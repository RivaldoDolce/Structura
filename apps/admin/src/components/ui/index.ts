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
export { BadgeStatut } from "./badge-statut";
export { Bouton } from "./bouton";
export type { BoutonProps, VarianteBouton } from "./bouton";
export { Cartouche } from "./cartouche";
export type { CartoucheProps, MesureCartouche } from "./cartouche";
export { Case } from "./case";
export type { CaseProps } from "./case";
export { Champ } from "./champ";
export type { ChampProps } from "./champ";
export { ConfirmationAction } from "./confirmation-action";
export { DialogueMotif } from "./dialogue-motif";
export type { DialogueMotifProps } from "./dialogue-motif";
export type { ConfirmationActionProps } from "./confirmation-action";
export { Panneau } from "./panneau";
export type { PanneauProps } from "./panneau";
export { Selecteur } from "./selecteur";
export type { OptionSelecteur, SelecteurProps } from "./selecteur";
export { Zone } from "./zone";
export type { ZoneProps } from "./zone";

/**
 * Barrel des états non-happy.
 *
 * Un seul import pour tout ce qui remplace un écran quand il ne peut pas
 * afficher sa donnée : chargement, vide, erreur, interdit, introuvable.
 * `MessageEtat` reste interne — un état a une forme et un ton propres, il
 * n'est pas destiné à être recomposé écran par écran.
 */
export { EtatChargement } from "./etat-chargement";
export type { EtatChargementProps } from "./etat-chargement";
export { EtatErreur } from "./etat-erreur";
export type { EtatErreurProps } from "./etat-erreur";
export { EtatInterdit } from "./etat-interdit";
export type { EtatInterditProps } from "./etat-interdit";
export { EtatIntrouvable } from "./etat-introuvable";
export type { EtatIntrouvableProps } from "./etat-introuvable";
export { EtatVide } from "./etat-vide";
export type { EtatVideProps } from "./etat-vide";
export { Annonce } from "./annonce";
export { SqueletteFormulaire } from "./squelette-formulaire";
export { SqueletteListe } from "./squelette-liste";

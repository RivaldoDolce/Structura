/**
 * Fond de la console — la trame de planche, statique.
 *
 * Une seule couche décorée derrière le travail : le quadrillage fin hérité de
 * la charte (filets à 4 % d'encre, pas 64 px). Ellen'est pas une scène : elle
 * n'a aucune animation, ne suit pas le pointeur, ne réagit à rien. Posée sur
 * un élément dédié plutôt que sur `body`, elle reste immobile pendant que le
 * contenu défile et ne provoque aucune repeinture du document.
 *
 * Le rendu est `aria-hidden` et `pointer-events: none` : c'est le papier, pas
 * une couche avec laquelle on interagit.
 */
export function Ambiance() {
  return <div aria-hidden="true" className="trame-atelier" />;
}

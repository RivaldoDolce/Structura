/**
 * Région d'annonce unique, toujours montée.
 *
 * Elle existe avant que le message n'arrive : une région live ajoutée au
 * moment du message n'est pas annoncée par les lecteurs d'écran. Elle réserve
 * sa hauteur pour ne pas déplacer la table quand le texte apparaît.
 *
 * Une seule région par écran : deux messages concurrents se couperaient la
 * parole et l'opérateur n'entendrait que le dernier.
 */
export function Annonce({ texte }: { texte: string }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className="text-encre-2 mb-4 min-h-5 text-sm text-pretty empty:mb-0"
    >
      {texte}
    </p>
  );
}

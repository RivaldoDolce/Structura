/**
 * Squelette d'un formulaire à deux colonnes.
 *
 * Il reprend la grille du formulaire réel — contenu principal à gauche,
 * panneaux de réglage à droite — pour que le chargement ne déplace pas la page
 * sous le curseur et ne fasse pas croire à un écran différent.
 *
 * Les hauteurs sont volontairement génériques : chaque formulaire garde sa
 * propre densité, mais la silhouette reste la même.
 */
export function SqueletteFormulaire() {
  return (
    <div aria-hidden="true" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex flex-col gap-4">
        <div className="bg-surface-2 h-96 animate-pulse rounded-lg" />
        <div className="bg-surface-2 h-48 animate-pulse rounded-lg" />
      </div>
      <div className="flex flex-col gap-4">
        <div className="bg-surface-2 h-40 animate-pulse rounded-lg" />
        <div className="bg-surface-2 h-72 animate-pulse rounded-lg" />
      </div>
    </div>
  );
}

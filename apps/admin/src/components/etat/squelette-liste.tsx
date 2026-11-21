/**
 * Squelette d'une liste dense.
 *
 * Il occupe la place du cartouche, de la barre de filtres et des lignes : le
 * chargement garde la structure de l'écran au lieu de la remplacer par un
 * anneau centré, qui ne dit rien de ce qui arrive.
 */
export function SqueletteListe({ lignes = 5 }: { lignes?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      <div className="bg-surface-2 h-9 animate-pulse rounded" />
      <div className="bg-surface-2 h-16 animate-pulse rounded-lg" />
      <div className="flex flex-col gap-2">
        {Array.from({ length: lignes }, (_, rang) => (
          <div key={rang} className="bg-surface-2 h-12 animate-pulse rounded-lg" />
        ))}
      </div>
    </div>
  );
}

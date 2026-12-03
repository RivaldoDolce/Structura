/** Barre d’avancement accessible : la valeur est lue, pas seulement peinte. */
export function BarreAvancement({
  valeur,
  etiquette,
}: {
  valeur: number;
  etiquette: string;
}) {
  return (
    <div className="flex min-w-32 items-center gap-2">
      <div
        role="progressbar"
        aria-label={etiquette}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={valeur}
        className="bg-surface-3 h-1.5 flex-1 overflow-hidden rounded-[2px]"
      >
        <div
          className="bg-accent-fond h-full transition-[width] duration-150 ease-out"
          style={{ width: `${valeur}%` }}
        />
      </div>
      <span className="text-encre-2 w-10 text-right font-mono text-xs">{valeur} %</span>
    </div>
  );
}

/**
 * Squelette de chargement.
 *
 * Les os reproduisent la forme du contenu qui remplacera la zone : un
 * rectangle plein pour une liste, des lignes pour un tableau. Un anneau
 * central ferait sauter la mise en page à l'arrivée des données. Ils sont
 * masqués aux lecteurs d'écran — une forme n'a rien à annoncer — et le
 * libellé, lui, est annoncé politely.
 */
export interface EtatChargementProps {
  /** Ce qui est en cours, en clair : « Chargement du tableau de bord ». */
  libelle?: string;
  /** Nombre d'os, à caler sur la hauteur du contenu final. */
  os?: number;
}

export function EtatChargement({ libelle = "Chargement", os = 4 }: EtatChargementProps) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3">
      <span className="sr-only">{libelle}</span>

      <div aria-hidden="true" className="flex flex-col gap-3">
        {Array.from({ length: os }, (_, index) => (
          <div key={index} className="bg-surface-2 h-16 animate-pulse rounded-md" />
        ))}
      </div>
    </div>
  );
}

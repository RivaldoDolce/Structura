import { cn } from "@/lib/cn";

import type { PointSerie, SegmentRepartition } from "@/schemas/admin";

/**
 * Trois visuels pour le tableau de bord, dessinés sans bibliothèque.
 *
 * Un graphique de console de production n'a rien d'un tableur : une barre, une
 * hauteur, une valeur écrite. Tout se lit donc en divs et en pourcentages —
 * aucune dépendance de plus, aucun canvas aveugle pour un lecteur d'écran, et
 * la palette reste celle de la feuille de style.
 *
 * Trois règles, dans cet ordre :
 * — **la valeur est écrite** à côté du trait : une longueur se compare, un
 *   nombre se retient ;
 * — **une seule teinte**, déclinée en paliers : quatre couleurs différentes ne
 *   racontent pas un entonnoir, elles décorent ;
 * — **le vide est nommé** : une planche à zéro doit le dire plutôt que de
 *   laisser croire à une panne de données.
 */

/** Part en pourcentage, à deux décimales, et jamais un `NaN` hérité d'un zéro. */
function part(valeur: number, base: number): string {
  if (base <= 0) {
    return "0%";
  }
  return `${Math.round((valeur / base) * 10000) / 100}%`;
}

/**
 * Publications par semaine, sur douze semaines.
 *
 * La liste est le graphique : chaque ligne porte sa semaine, sa valeur et sa
 * barre. Un `role="img"` avec un résumé aurait volé les nombres à qui les lit
 * en braille ou en texte, pour ne rien donner de plus à l'œil.
 */
export function HistogrammePublications({ serie }: { serie: readonly PointSerie[] }) {
  const maximale = serie.reduce((plus, point) => Math.max(plus, point.valeur), 0);
  const totale = serie.reduce((somme, point) => somme + point.valeur, 0);
  const derniere = serie.length - 1;

  return (
    <div className="flex flex-col gap-2 px-4 py-3">
      {totale === 0 ? (
        <p className="text-encre-2 text-xs">
          Aucune publication sur les {serie.length} dernières semaines.
        </p>
      ) : (
        <p className="text-encre-2 text-xs">
          <span className="text-encre font-mono tabular-nums">{totale}</span> publications sur{" "}
          {serie.length} semaines, <span className="text-encre font-mono tabular-nums">{serie[derniere]?.valeur ?? 0}</span>{" "}
          cette semaine.
        </p>
      )}

      <ul
        aria-label={`Publications par semaine, ${serie.length} dernières semaines`}
        className="border-ligne flex items-end gap-1 border-b pb-1"
      >
        {serie.map((point, index) => (
          <li
            key={point.libelle}
            aria-label={`Semaine du ${point.libelle} : ${point.valeur} publication${point.valeur > 1 ? "s" : ""}`}
            className="flex min-w-0 flex-1 flex-col items-center gap-1"
          >
            <span className="text-encre-3 font-mono text-xs tabular-nums">{point.valeur}</span>
            <span className="flex h-16 w-full items-end">
              <span
                data-testid="barre-semaine"
                data-semaine={index === derniere ? "courante" : "ecoulee"}
                style={{ height: part(point.valeur, maximale) }}
                className={cn(
                  "w-full rounded-xs transition-[height] duration-150 ease-out",
                  index === derniere ? "bg-accent" : "bg-accent-fond"
                )}
              />
            </span>
            {/* Une étiquette sur trois, plus la dernière : douze dates à
                46 px de large ne se lisent pas, elles se chevauchent. */}
            <span className="text-encre-3 font-mono text-xs whitespace-nowrap">
              {index % 3 === 0 || index === derniere ? point.libelle : "\u00A0"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Pipeline : une barre, quatre paliers de la même teinte.
 *
 * La largeur de chaque part se lit sur la barre, sa valeur et sa part de
 * l'entrée se lisent dans la légende. La première étape sert de base au
 * pourcentage : c'est elle qui répond à « combien des demandes sont encore
 * là ? », et non « combien parmi la somme des étapes » — une somme d'étapes
 * n'est pas une population.
 */
export function BarrePipeline({ segments }: { segments: readonly SegmentRepartition[] }) {
  const totale = segments.reduce((somme, segment) => somme + segment.valeur, 0);
  const entree = segments[0]?.valeur ?? 0;

  return (
    <div className="flex flex-col gap-3 px-4 py-3">
      <div aria-hidden="true" className="bg-surface-2 flex h-1.5 overflow-hidden rounded-xs">
        {segments.map((segment, index) => (
          <span
            key={segment.id}
            data-testid="part-pipeline"
            style={{ width: part(segment.valeur, totale) }}
            className={cn("h-full", `rampe-${Math.min(index + 1, 6)}`)}
          />
        ))}
      </div>

      {totale === 0 ? (
        <p className="text-encre-2 text-xs">Aucune affaire en cours sur ces étapes.</p>
      ) : null}

      <ul aria-label="Pipeline commercial" className="flex flex-col gap-1.5">
        {segments.map((segment, index) => (
          <li key={segment.id} className="text-encre-2 flex items-baseline gap-2 text-xs">
            <span
              aria-hidden="true"
              className={cn("size-2 shrink-0 translate-y-px", `rampe-${Math.min(index + 1, 6)}`)}
            />
            <span className="min-w-0 flex-1 truncate">{segment.libelle}</span>
            <span className="text-encre font-mono tabular-nums">{segment.valeur}</span>
            <span className="text-encre-3 w-12 text-right font-mono tabular-nums">
              {part(segment.valeur, entree)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Charge d'exécution par phase.
 *
 * Des barres horizontales plutôt qu'un anneau : la comparaison se fait à
 * hauteur d'œil, ligne à ligne, et chaque phase garde son nom écrit en face de
 * sa longueur.
 */
export function BarresPhases({ segments }: { segments: readonly SegmentRepartition[] }) {
  const maximale = segments.reduce((plus, segment) => Math.max(plus, segment.valeur), 0);

  if (segments.length === 0) {
    return <p className="text-encre-2 px-4 py-4 text-xs">Aucun chantier en cours.</p>;
  }

  return (
    <ul aria-label="Chantiers par phase" className="flex flex-col gap-2 px-4 py-3">
      {segments.map((segment) => (
        <li key={segment.id} className="flex items-center gap-3">
          <span className="text-encre-2 w-24 shrink-0 truncate text-xs">{segment.libelle}</span>
          <span className="bg-surface-2 h-1.5 min-w-0 flex-1 overflow-hidden rounded-xs">
            <span
              data-longueur={part(segment.valeur, maximale)}
              style={{ width: part(segment.valeur, maximale) }}
              className="bg-accent-fond block h-full"
            />
          </span>
          <span className="text-encre w-6 shrink-0 text-right font-mono text-xs tabular-nums">
            {segment.valeur}
          </span>
        </li>
      ))}
    </ul>
  );
}

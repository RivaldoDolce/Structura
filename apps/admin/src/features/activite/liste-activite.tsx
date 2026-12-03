import { Badge } from "@/components/ui";
import {
  LIBELLES_ACTIONS_AUDIT,
  LIBELLES_ENTITES_AUDIT,
  estActionSensible,
} from "@/domaine/activite";
import { formatDate, formatDateHeure, formatDateRelative } from "@/lib/formatage";

import type { EvenementAudit } from "@/schemas/activite";

export interface ProprietesListeActivite {
  evenements: readonly EvenementAudit[];
  /** Instant de référence des libellés relatifs, injecté par les tests. */
  maintenant?: Date;
}

/**
 * Journal groupé par jour, du plus récent au plus ancien.
 *
 * Chaque entrée nomme l'action, l'acteur et l'objet ; la trace technique
 * (avant/après, adresse IP) reste repliée pour ne pas noyer la lecture.
 */
export function ListeActivite({ evenements, maintenant }: ProprietesListeActivite) {
  const groupes = grouperParJour(evenements);

  return (
    <div className="flex flex-col gap-6">
      {groupes.map((groupe) => (
        <section key={groupe.jour} aria-labelledby={`activite-${groupe.jour}`}>
          <h2
            id={`activite-${groupe.jour}`}
            className="font-mono text-encre-3 mb-3 text-xs font-medium tracking-[0.04em] uppercase"
          >
            {groupe.jour}
          </h2>

          <ol className="border-ligne bg-surface flex flex-col divide-y rounded-lg border">
            {groupe.evenements.map((evenement) => (
              <li key={evenement.id} className="px-4 py-4 sm:px-5">
                <article aria-labelledby={`activite-resume-${evenement.id}`}>
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <Badge
                        ton={estActionSensible(evenement.action) ? "attention" : "neutre"}
                      >
                        {LIBELLES_ACTIONS_AUDIT[evenement.action]}
                      </Badge>
                      <span className="text-encre-2 text-xs">
                        {LIBELLES_ENTITES_AUDIT[evenement.entite]}
                      </span>
                    </div>
                    <time
                      dateTime={evenement.creeLe}
                      title={formatDateHeure(evenement.creeLe)}
                      className="text-encre-3 shrink-0 font-mono text-xs tabular-nums"
                    >
                      {formatDateRelative(evenement.creeLe, maintenant)}
                    </time>
                  </div>

                  <h3
                    id={`activite-resume-${evenement.id}`}
                    className="text-encre mt-2 text-sm leading-snug font-medium text-pretty"
                  >
                    {evenement.resume}
                  </h3>

                  <p className="text-encre-2 mt-1 flex flex-wrap items-center gap-x-1.5 text-xs">
                    <span>{evenement.acteurNom}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDateHeure(evenement.creeLe)}</span>
                  </p>

                  <Trace evenement={evenement} />
                </article>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function grouperParJour(
  evenements: readonly EvenementAudit[]
): { jour: string; evenements: EvenementAudit[] }[] {
  const groupes: { jour: string; evenements: EvenementAudit[] }[] = [];

  for (const evenement of evenements) {
    const jour = formatDate(evenement.creeLe);
    const dernier = groupes[groupes.length - 1];
    if (dernier && dernier.jour === jour) {
      dernier.evenements.push(evenement);
    } else {
      groupes.push({ jour, evenements: [evenement] });
    }
  }

  return groupes;
}

function Trace({ evenement }: { evenement: EvenementAudit }) {
  return (
    <details className="group mt-3">
      <summary className="text-encre-2 hover:text-encre inline-flex cursor-pointer list-none items-center gap-1.5 text-xs font-medium transition-colors">
        <span
          aria-hidden="true"
          className="transition-transform group-open:rotate-90"
        >
          ›
        </span>
        Trace technique
      </summary>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <BlocTrace titre="Avant" valeur={evenement.ancien} />
        <BlocTrace titre="Après" valeur={evenement.nouveau} />
      </div>

      <dl className="text-encre-2 mt-3 grid gap-1 text-xs sm:grid-cols-2">
        <div className="flex gap-1.5">
          <dt className="text-encre-3">Entité</dt>
          <dd className="font-mono break-all">{evenement.entiteId ?? "—"}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-encre-3">Adresse IP</dt>
          <dd className="font-mono">{evenement.ip ?? "—"}</dd>
        </div>
        <div className="flex gap-1.5 sm:col-span-2">
          <dt className="text-encre-3">Identifiant de l'acteur</dt>
          <dd className="font-mono break-all">{evenement.acteurId ?? "—"}</dd>
        </div>
      </dl>
    </details>
  );
}

function BlocTrace({ titre, valeur }: { titre: string; valeur: Record<string, unknown> | null }) {
  const entrees = valeur === null ? [] : Object.entries(valeur);

  return (
    <div className="border-ligne bg-surface-2/50 rounded-md border px-3 py-2">
      <p className="font-mono text-encre-3 font-medium tracking-[0.04em] uppercase text-xs">
        {titre}
      </p>
      {entrees.length === 0 ? (
        <p className="text-encre-2 mt-1 text-xs">Aucune valeur</p>
      ) : (
        <dl className="mt-1 flex flex-col gap-1">
          {entrees.map(([cle, contenu]) => (
            <div key={cle} className="flex flex-wrap gap-x-2 text-xs">
              <dt className="text-encre-2 font-mono">{cle}</dt>
              <dd className="text-encre min-w-0 font-mono break-all">
                {valeurLisible(contenu)}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function valeurLisible(valeur: unknown): string {
  if (valeur === null || valeur === undefined) return "—";
  if (typeof valeur === "string") return valeur;
  if (typeof valeur === "number" || typeof valeur === "boolean") {
    return String(valeur);
  }
  const serialise = JSON.stringify(valeur);
  return serialise === undefined ? "—" : serialise;
}

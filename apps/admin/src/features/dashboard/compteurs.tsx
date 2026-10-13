import { formatNombre } from "@/lib/formatage";
import type { Compteurs } from "@/schemas/admin";

/**
 * Quatre compteurs, quatre seuils d'action.
 *
 * `tabular-nums` aligne les chiffres : c'est ce qui permet de comparer deux
 * compteurs d'un coup d'œil. Une pastille rouge sur le zéro serait un
 * mensonge visuel — un compteur ne devient pas alarmant parce qu'on l'a
 * coloré.
 */
const LIBELLES: Record<keyof Compteurs, string> = {
  leadsNouveaux: "Leads nouveaux",
  devisATraiter: "Devis à traiter",
  commandesEnAttente: "Commandes en attente",
  contenusBrouillons: "Contenus brouillons",
};

export function CompteursVueGlobale({ compteurs }: { compteurs: Compteurs }) {
  return (
    <section aria-label="Compteurs" className="flex flex-col gap-3">
      <h2 className="text-encre text-sm font-semibold tracking-tight">Vue globale</h2>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(Object.keys(LIBELLES) as (keyof Compteurs)[]).map((cle) => (
          <div
            key={cle}
            className="border-ligne bg-surface flex flex-col gap-1 rounded-lg border px-4 py-3"
          >
            <dt className="text-encre-2 text-xs">{LIBELLES[cle]}</dt>
            <dd className="text-encre text-2xl leading-none font-semibold tracking-tight tabular-nums">
              {formatNombre(compteurs[cle])}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

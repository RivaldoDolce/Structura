import { Link } from "react-router-dom";

import { formatNombre } from "@/lib/formatage";
import { cheminAdmin } from "@/navigation/chemins";
import { ROUTE_PAR_MODULE } from "@/navigation/routes-modules";

import type { Compteurs } from "@/schemas/admin";
import type { ModuleId } from "@/types/navigation";

/**
 * Le rail de mesures (cahier §14.1).
 *
 * Quatre chiffres d'exploitation, posés sur une seule planche séparée par des
 * filets — et non quatre cartes flottantes : une carte par chiffre donne à
 * voir du vide, la planche donne à lire une instrument. Le contour porteur est
 * peint en couleur de filet et les cellules en couleur de surface ; l'écart
 * d'un pixel entre elles fait le trait, à quelque largeur d'écran que ce soit.
 *
 * Chaque cellule est le lien vers la file qu'elle compte. Un compteur qu'on
 * ne peut pas ouvrir est un chiffre décoratif : l'opérateur doit passer du
 * « combien » au « lesquels » en un geste.
 *
 * `tabular-nums` aligne les chiffres : c'est ce qui permet de comparer deux
 * mesures d'un coup d'œil. Aucune couleur d'alerte n'est appliquée ici — un
 * compteur ne devient pas alarmant parce qu'on l'a peint, le seuil d'action
 * s'écrit dans la file, pas dans le rail.
 */
const MESURES: Array<{ cle: keyof Compteurs; libelle: string; module: ModuleId }> = [
  { cle: "leadsNouveaux", libelle: "Leads nouveaux", module: "leads" },
  { cle: "devisATraiter", libelle: "Devis à traiter", module: "devis" },
  { cle: "commandesEnAttente", libelle: "Commandes en attente", module: "commandes" },
  { cle: "contenusBrouillons", libelle: "Contenus brouillons", module: "contenus" },
];

export function CompteursVueGlobale({ compteurs }: { compteurs: Compteurs }) {
  return (
    <section aria-label="Compteurs de pilotage" className="flex flex-col gap-2">
      <div className="entete-section">
        <span aria-hidden="true" className="indice-section">
          01
        </span>
        <h2 className="text-encre font-display text-sm leading-5 font-semibold">Vue globale</h2>
      </div>

      <dl className="bg-ligne border-ligne grid grid-cols-2 overflow-hidden rounded-md border gap-px sm:grid-cols-4">
        {MESURES.map(({ cle, libelle, module }) => (
          <div key={cle} className="bg-surface min-w-0">
            {/* Un lien de cellule, pas de zone morte : tout ce que la mesure
                occupe doit réagir au clic. Le survol est traité par la feuille
                de style (:focus-visible global, transition de couleur). */}
            <Link
              to={cheminAdmin(ROUTE_PAR_MODULE[module])}
              className="hover:bg-surface-2 flex h-full flex-col gap-1 px-4 py-3 transition-colors"
            >
              <dt className="text-encre-2 font-mono text-xs uppercase">{libelle}</dt>
              <dd className="text-encre font-display text-mesure font-semibold tabular-nums">
                {formatNombre(compteurs[cle])}
              </dd>
            </Link>
          </div>
        ))}
      </dl>
    </section>
  );
}

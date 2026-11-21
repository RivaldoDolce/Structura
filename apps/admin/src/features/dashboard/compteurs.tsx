import { useRef } from "react";
import type { PointerEvent as EvenementPointeurReact } from "react";
import { Contact, FileText, Receipt, Truck } from "lucide-react";

import { formatNombre } from "@/lib/formatage";
import type { Compteurs } from "@/schemas/admin";

/**
 * Quatre compteurs, quatre seuils d'action.
 *
 * `tabular-nums` aligne les chiffres : c'est ce qui permet de comparer deux
 * compteurs d'un coup d'œil. Une pastille rouge sur le zéro serait un
 * mensonge visuel — un compteur ne devient pas alarmant parce qu'on l'a
 * coloré. L'icône ne porte pas le sens (le libellé l'écrit) : elle donne au
 * regard un point d'ancrage, dans la teinte de l'accent.
 *
 * v3.1 : la tuile s'incline de trois degrés au maximum sous le pointeur et
 * reçoit un projecteur local. L'effet est purement visuel — aucune valeur
 * n'est écrite par le survol — et se coupe en mouvement réduit.
 */
const TUILES: Array<{ cle: keyof Compteurs; libelle: string; Icone: typeof Contact }> = [
  { cle: "leadsNouveaux", libelle: "Leads nouveaux", Icone: Contact },
  { cle: "devisATraiter", libelle: "Devis à traiter", Icone: Receipt },
  { cle: "commandesEnAttente", libelle: "Commandes en attente", Icone: Truck },
  { cle: "contenusBrouillons", libelle: "Contenus brouillons", Icone: FileText },
];

export function CompteursVueGlobale({ compteurs }: { compteurs: Compteurs }) {
  return (
    <section aria-label="Compteurs" className="flex flex-col gap-4">
      <div className="entete-section">
        <span aria-hidden="true" className="indice-section">
          01
        </span>
        <h2 className="text-encre text-base font-semibold tracking-tight">Vue globale</h2>
      </div>

      <dl className="grille-mesures grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TUILES.map(({ cle, libelle, Icone }, rang) => (
          <Tuile
            key={cle}
            libelle={libelle}
            Icone={Icone}
            valeur={compteurs[cle]}
            rang={rang + 1}
          />
        ))}
      </dl>
    </section>
  );
}

interface ProprietesTuile {
  libelle: string;
  Icone: typeof Contact;
  valeur: number;
  /** Rang d'affichage, écrit en index décoratif — jamais lu par un lecteur d'écran. */
  rang: number;
}

/** Inclinaison maximale, en degrés : au-delà, la carte devient un jouet. */
const INCLINAISON_MAX = 3;

function Tuile({ libelle, Icone, valeur, rang }: ProprietesTuile) {
  const reference = useRef<HTMLDivElement>(null);
  // La préférence est lue une fois : elle ne change pas pendant une session
  // de travail, et la relire à chaque frame coûterait un accès média inutile.
  const mouvementReduit = useRef(
    typeof window === "undefined"
      ? false
      : window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const surDeplacement = (evenement: EvenementPointeurReact<HTMLDivElement>): void => {
    if (mouvementReduit.current) {
      return;
    }
    const tuile = reference.current;
    if (tuile === null) {
      return;
    }

    const cadre = tuile.getBoundingClientRect();
    const relatifX = (evenement.clientX - cadre.left) / cadre.width - 0.5;
    const relatifY = (evenement.clientY - cadre.top) / cadre.height - 0.5;

    tuile.style.setProperty("--inclinaison-x", `${(-relatifY * INCLINAISON_MAX).toFixed(2)}deg`);
    tuile.style.setProperty("--inclinaison-y", `${(relatifX * INCLINAISON_MAX).toFixed(2)}deg`);
    tuile.style.setProperty("--carte-x", `${evenement.clientX - cadre.left}px`);
    tuile.style.setProperty("--carte-y", `${evenement.clientY - cadre.top}px`);
  };

  const surSortie = (): void => {
    const tuile = reference.current;
    if (tuile === null) {
      return;
    }
    tuile.style.setProperty("--inclinaison-x", "0deg");
    tuile.style.setProperty("--inclinaison-y", "0deg");
    tuile.style.removeProperty("--carte-x");
    tuile.style.removeProperty("--carte-y");
  };

  return (
    <div
      ref={reference}
      onPointerMove={surDeplacement}
      onPointerLeave={surSortie}
      className="carte-lumiere tuile-mesure border-ligne bg-surface shadow-panneau flex flex-col gap-3 rounded-lg border px-5 py-4"
    >
      <dt className="flex items-center justify-between gap-3">
        <span className="text-encre-2 truncate text-[0.8125rem]">{libelle}</span>
        <span
          aria-hidden="true"
          className="bg-accent/12 text-accent flex size-9 shrink-0 items-center justify-center rounded-md"
        >
          <Icone className="size-4.5" strokeWidth={1.75} />
        </span>
      </dt>

      <dd className="text-encre text-[2rem] leading-none font-semibold tracking-tight tabular-nums">
        {formatNombre(valeur)}
        <span aria-hidden="true" className="indice-tuile">
          {String(rang).padStart(2, "0")}
        </span>
      </dd>
    </div>
  );
}
